import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { COURSES } from '@/data/courses/courses'
import { FAULTS } from '@/data/faults/faults'
import {
  COURSE_TEACHING_SCRIPTS,
  getCourseEnrichmentMeta,
} from '@/data/teaching/courseTeachingData'
import { TRACE_SCENARIO_GUIDES } from '@/data/teaching/traceScenarioScripts'
import { useEtcdStore } from '@/kubernetes/api-server/store'
import { useProgressStore } from '@/stores/useProgressStore'
import { useYamlEditorStore } from '@/stores/useYamlEditorStore'
import { CourseDiagram } from '@/components/Course/CourseDiagram'
import { TeachingPlayer } from '@/components/Teaching/TeachingPlayer'
import { RichQuizPanel } from '@/components/Teaching/RichQuizPanel'
import { Cluster3DView } from '@/components/Cluster3D/Cluster3DView'
import { ResizableSplitPane } from '@/components/Layout/ResizableSplitPane'
import { runKubectlCommand } from '@/terminal/commands/runKubectlCommand'
import { progressEngine } from '@/teaching'

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const course = useMemo(() => COURSES.find((item) => item.id === courseId), [courseId])

  if (!course) {
    return (
      <div className="text-sm text-slate-500 dark:text-slate-400">
        没有找到这节课，
        <Link to="/courses" className="text-sky-600 underline dark:text-sky-400">
          返回课程中心
        </Link>
      </div>
    )
  }

  return <CourseDetailBody key={course.id} course={course} />
}

function CourseDetailBody({ course }: { course: (typeof COURSES)[number] }) {
  const navigate = useNavigate()
  const resources = useEtcdStore((state) => state.resources)
  const completedCourseIds = useProgressStore((state) => state.completedCourseIds)
  const masteredCourseIds = useProgressStore((state) => state.masteredCourseIds)
  const markCourseCompleted = useProgressStore((state) => state.markCourseCompleted)
  const toggleCourseMastered = useProgressStore((state) => state.toggleCourseMastered)
  const recordQuizResult = useProgressStore((state) => state.recordQuizResult)
  const touchStudyDay = useProgressStore((state) => state.touchStudyDay)

  const [verifyMessage, setVerifyMessage] = useState<string | null>(null)
  const [commandOutput, setCommandOutput] = useState<string | null>(null)
  const [faultOutput, setFaultOutput] = useState<string | null>(null)

  const teachingScript = COURSE_TEACHING_SCRIPTS[course.id]
  const meta = useMemo(() => getCourseEnrichmentMeta(course.id), [course.id])
  const relatedTrace = useMemo(
    () => TRACE_SCENARIO_GUIDES.find((t) => t.id === meta.relatedTraceId),
    [meta.relatedTraceId]
  )
  const relatedFault = useMemo(
    () => FAULTS.find((f) => f.id === meta.relatedFaultId),
    [meta.relatedFaultId]
  )

  useEffect(() => {
    touchStudyDay()
    progressEngine.recordSession({
      route: `/courses/${course.id}`,
      title: `第 ${course.index} 课：${course.title}`,
      scriptId: teachingScript?.id,
    })
  }, [touchStudyDay, course.id, course.index, course.title, teachingScript?.id])

  const completed = completedCourseIds.includes(course.id)
  const mastered = masteredCourseIds.includes(course.id)
  const currentIndex = COURSES.findIndex((item) => item.id === course.id)
  const prevCourse = COURSES[currentIndex - 1]
  const nextCourse = COURSES[currentIndex + 1]

  function handleVerify() {
    if (!course?.verification) return
    const passed = course.verification.verify(Object.values(resources))
    if (passed) {
      markCourseCompleted(course.id)
      progressEngine.completeDailyTask('course-study')
      setVerifyMessage('验证通过！虚拟集群里的实际状态已经达成本课目标。')
    } else {
      setVerifyMessage('还没有达成目标，请对照上面的操作提示再检查一下。')
    }
  }

  function handleRunCommand(cmd: string) {
    const res = runKubectlCommand(cmd)
    setCommandOutput(`$ ${cmd}\n${res.lines.join('\n')}`)
  }

  function handleOpenYamlInLab() {
    if (course.yamlExample) {
      useYamlEditorStore.getState().setContent(course.yamlExample)
    }
    navigate('/yaml-lab')
  }

  return (
    <div className="flex flex-col gap-5 pb-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/courses"
            className="text-sm text-sky-600 underline dark:text-sky-400"
          >
            ← 返回课程中心
          </Link>
          <h1 className="mt-2 text-xl font-bold">
            第 {course.index} 课：{course.title}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">{meta.titleEn}</span>
            {completed && (
              <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                已完成
              </span>
            )}
            {mastered && (
              <span className="rounded bg-sky-100 px-2 py-0.5 font-semibold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                ★ 已掌握
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => toggleCourseMastered(course.id)}
            className={`rounded-md border px-3 py-1.5 font-semibold ${
              mastered
                ? 'border-sky-500 bg-sky-600 text-white'
                : 'border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            {mastered ? '★ 已标记掌握' : '标记为已掌握'}
          </button>
          <Link
            to="/terminal"
            className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            打开 kubectl 终端
          </Link>
        </div>
      </div>

      {/* Dual-speaker Alex & Ken Player + Synced 3D Architecture Preview (draggable split) */}
      <ResizableSplitPane
        storageKey="k8s-lab-split-course-podcast-v1"
        defaultRightPercent={42}
        minRightPercent={25}
        maxRightPercent={70}
        left={
          teachingScript ? (
            <TeachingPlayer script={teachingScript} onRunCommand={handleRunCommand} />
          ) : null
        }
        right={
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                本课联动 3D 架构演示（高亮：{meta.components3d.join(' · ')}）
              </span>
              <Link
                to="/cluster?view=3d"
                className="text-sky-600 hover:underline dark:text-sky-400"
              >
                全屏 3D 探索 →
              </Link>
            </div>
            <Cluster3DView
              compact
              hidePlayer
              externalHighlights={meta.components3d}
              heightClassName="h-72"
            />
          </div>
        }
      />

      <Section title="学习目标">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {course.objectives.map((objective) => (
            <li key={objective}>{objective}</li>
          ))}
        </ul>
      </Section>

      <Section title="概念说明">
        <div className="space-y-3 text-sm leading-relaxed">
          {course.concept.map((paragraph, index) => (
            <p key={index} className="whitespace-pre-line">
              {paragraph}
            </p>
          ))}
        </div>
      </Section>

      <Section title="架构图">
        <CourseDiagram steps={course.diagram} />
      </Section>

      <Section title="操作步骤">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {course.steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </Section>

      <Section title="命令示例（可直接在虚拟集群试跑）">
        <div className="space-y-2">
          {course.commandExamples.map((command) => (
            <div
              key={command}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-900 px-3 py-2 text-xs text-slate-100"
            >
              <code className="overflow-x-auto font-mono">{command}</code>
              <button
                type="button"
                onClick={() => handleRunCommand(command)}
                className="shrink-0 rounded bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-500"
              >
                ▶ 运行模拟
              </button>
            </div>
          ))}
          {commandOutput && (
            <pre className="max-h-56 overflow-auto rounded-md border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-emerald-300">
              {commandOutput}
            </pre>
          )}
        </div>
      </Section>

      {course.yamlExample && (
        <Section title="YAML 示例与逐行精讲入口">
          <div className="space-y-2">
            <pre className="overflow-x-auto rounded-md bg-slate-900 px-3 py-2 text-xs text-slate-100">
              {course.yamlExample}
            </pre>
            <button
              type="button"
              onClick={handleOpenYamlInLab}
              className="rounded-md border border-indigo-400 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
            >
              载入 YAML 实验室进行逐行精讲与 Apply →
            </button>
          </div>
        </Section>
      )}

      {/* Related Trace & Fault Troubleshooting */}
      {(relatedTrace || relatedFault) && (
        <div className="grid gap-4 md:grid-cols-2">
          {relatedTrace && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-bold">关联请求追踪（Trace）</h2>
              <p className="mt-1 font-medium text-sky-700 dark:text-sky-300">
                {relatedTrace.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {relatedTrace.realK8sPrincipleZh}
              </p>
              <Link
                to="/traces"
                className="mt-2 inline-block text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400"
              >
                打开请求追踪器观察 3D 链路 →
              </Link>
            </section>
          )}

          {relatedFault && (
            <section className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 text-sm dark:border-amber-900 dark:bg-amber-950/20">
              <h2 className="font-bold">关联故障排查任务</h2>
              <p className="mt-1 font-medium text-amber-800 dark:text-amber-300">
                {relatedFault.title}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                故障表象：{relatedFault.visualHint}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {relatedFault.interactive && (
                  <button
                    type="button"
                    onClick={() => {
                      relatedFault.inject()
                      setFaultOutput(
                        `已注入故障「${relatedFault.title}」，请前往虚拟集群或终端排查。`
                      )
                    }}
                    className="rounded bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700"
                  >
                    注入此故障练习排障
                  </button>
                )}
                {relatedFault.interactive && (
                  <button
                    type="button"
                    onClick={() => {
                      relatedFault.fix()
                      setFaultOutput(`已执行一键修复「${relatedFault.title}」。`)
                    }}
                    className="rounded border border-emerald-500 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300"
                  >
                    一键修复
                  </button>
                )}
                <Link
                  to="/fault-lab"
                  className="self-center text-sky-600 hover:underline dark:text-sky-400"
                >
                  进入故障实验室 →
                </Link>
              </div>
              {faultOutput && (
                <p className="mt-2 rounded bg-white/80 p-2 text-xs dark:bg-slate-900">
                  {faultOutput}
                </p>
              )}
            </section>
          )}
        </div>
      )}

      <Section title="交互实验">
        {course.verification ? (
          <div className="space-y-2 text-sm">
            <p>{course.verification.instruction}</p>
            <p className="text-slate-500 dark:text-slate-400">
              在 kubectl 终端、YAML 实验室或拖拽设计器里完成上面的操作后，点击“验证”。
            </p>
            <button
              type="button"
              onClick={handleVerify}
              className="rounded-md border border-sky-400 bg-sky-50 px-3 py-1.5 text-sky-700 hover:bg-sky-100 dark:border-sky-600 dark:bg-sky-950 dark:text-sky-300 dark:hover:bg-sky-900"
            >
              验证
            </button>
            {verifyMessage && <p>{verifyMessage}</p>}
          </div>
        ) : (
          <div className="space-y-2 text-sm">
            <p className="text-slate-500 dark:text-slate-400">
              本课属于讲解型课程，涉及的资源类型或机制当前虚拟集群尚未实现，暂不支持交互校验。
            </p>
            {!completed && (
              <button
                type="button"
                onClick={() => markCourseCompleted(course.id)}
                className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
              >
                标记为已完成
              </button>
            )}
          </div>
        )}
      </Section>

      <Section title="多题型知识检查（自动记录错题与复习建议）">
        <RichQuizPanel
          moduleId={course.id}
          questions={teachingScript?.quiz ?? []}
          onEvaluated={(summary) => {
            recordQuizResult(course.id, {
              correct: summary.correct,
              total: summary.total,
            })
            if (summary.percentage >= 80) {
              progressEngine.completeDailyTask('quiz-check')
            }
          }}
        />
      </Section>

      <Section title="常见错误">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {course.commonMistakes.map((mistake, index) => (
            <li key={index}>{mistake}</li>
          ))}
        </ul>
      </Section>

      <Section title="本课总结">
        <p className="text-sm leading-relaxed">{course.summary}</p>
      </Section>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        {prevCourse ? (
          <Link
            to={`/courses/${prevCourse.id}`}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            ← 上一课：第 {prevCourse.index} 课 {prevCourse.title}
          </Link>
        ) : (
          <span />
        )}
        {nextCourse && (
          <Link
            to={`/courses/${nextCourse.id}`}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            下一课：第 {nextCourse.index} 课 {nextCourse.title} →
          </Link>
        )}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}
