import { useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { COURSES } from '@/data/courses/courses'
import { LABS } from '@/data/labs/labs'
import { useProgressStore } from '@/stores/useProgressStore'
import { useTerminalHistoryStore } from '@/stores/useTerminalHistoryStore'
import { useEtcdStore } from '@/kubernetes/api-server/store'
import { tokenize } from '@/terminal/parser/tokenize'
import { SUBCOMMANDS } from '@/terminal/autocomplete/getCompletions'
import { ALL_RESOURCE_KINDS } from '@/types/k8s'

export function ProgressPage() {
  const completedCourseIds = useProgressStore((state) => state.completedCourseIds)
  const masteredCourseIds = useProgressStore((state) => state.masteredCourseIds)
  const completedLabIds = useProgressStore((state) => state.completedLabIds)
  const labScores = useProgressStore((state) => state.labScores)
  const quizResults = useProgressStore((state) => state.quizResults)
  const streakDays = useProgressStore((state) => state.streakDays)
  const lastStudyDate = useProgressStore((state) => state.lastStudyDate)
  const wrongQuestions = useProgressStore((state) => state.wrongQuestions)
  const reviewPlan = useProgressStore((state) => state.reviewPlan)
  const markWrongQuestionReviewed = useProgressStore(
    (state) => state.markWrongQuestionReviewed
  )
  const removeWrongQuestion = useProgressStore((state) => state.removeWrongQuestion)
  const toggleReviewPlanItem = useProgressStore((state) => state.toggleReviewPlanItem)
  const removeReviewPlanItem = useProgressStore((state) => state.removeReviewPlanItem)
  const resetProgress = useProgressStore((state) => state.resetProgress)

  const commandHistory = useTerminalHistoryStore((state) => state.history)
  const resources = useEtcdStore((state) => state.resources)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const overallPercent = Math.round(
    ((completedCourseIds.length + completedLabIds.length) /
      (COURSES.length + LABS.length)) *
      100
  )

  const usedSubcommands = useMemo(() => {
    const used = new Set<string>()
    for (const command of commandHistory) {
      const tokens = tokenize(command)
      if (tokens[0] === 'kubectl' && tokens[1]) {
        used.add(tokens[1])
      }
    }
    return used
  }, [commandHistory])
  const commandMasteryPercent = Math.round(
    (usedSubcommands.size / SUBCOMMANDS.length) * 100
  )

  const usedResourceKinds = useMemo(
    () => new Set(Object.values(resources).map((resource) => resource.kind)),
    [resources]
  )
  const resourceMasteryPercent = Math.round(
    (usedResourceKinds.size / ALL_RESOURCE_KINDS.length) * 100
  )

  const totalScore = Object.values(labScores).reduce((sum, score) => sum + score, 0)
  const weakTopics = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of wrongQuestions) {
      if (item.reviewed) continue
      counts.set(item.topic, (counts.get(item.topic) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count)
  }, [wrongQuestions])

  function handleReset() {
    const confirmed = window.confirm('确定要重置全部学习数据吗？此操作无法撤销。')
    if (!confirmed) return
    resetProgress()
  }

  function handleExport() {
    const data = useProgressStore.getState()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'k8s-lab-progress.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleImportClick() {
    fileInputRef.current?.click()
  }

  async function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      useProgressStore.setState(parsed)
      window.alert('学习数据已导入。')
    } catch {
      window.alert('导入失败：文件内容不是有效的学习数据 JSON。')
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-10">
      <div>
        <h1 className="text-xl font-bold">学习进度与错题复习看板</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          所有进度、断点续学、错题记录与自定义复习计划均保存在浏览器 localStorage
          里，刷新页面后完整保留。
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="总体学习进度" value={`${overallPercent}%`} />
        <StatCard
          label="课程完成率"
          value={`${completedCourseIds.length}/${COURSES.length}`}
        />
        <StatCard
          label="已掌握课程"
          value={`${masteredCourseIds.length}/${COURSES.length}`}
        />
        <StatCard label="实验完成率" value={`${completedLabIds.length}/${LABS.length}`} />
        <StatCard label="命令掌握率" value={`${commandMasteryPercent}%`} />
        <StatCard label="资源掌握情况" value={`${resourceMasteryPercent}%`} />
        <StatCard label="连续学习天数" value={`${streakDays} 天`} />
        <StatCard label="累计实验得分" value={`${totalScore} 分`} />
        <StatCard
          label="待复习错题"
          value={`${wrongQuestions.filter((q) => !q.reviewed).length} 道`}
        />
        <StatCard label="最近学习记录" value={lastStudyDate ?? '暂无'} />
      </div>

      <Section title="各课程进度">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
          {COURSES.map((course) => {
            const completed = completedCourseIds.includes(course.id)
            const mastered = masteredCourseIds.includes(course.id)
            const quiz = quizResults[course.id]
            return (
              <Link
                key={course.id}
                to={`/courses/${course.id}`}
                className={`rounded-md border px-2 py-1.5 text-xs transition hover:bg-slate-50 dark:hover:bg-slate-800 ${
                  mastered
                    ? 'border-sky-400 text-sky-700 dark:border-sky-700 dark:text-sky-300'
                    : completed
                      ? 'border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-400'
                      : 'border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400'
                }`}
              >
                第 {course.index} 课 {mastered ? '★' : completed ? '✓' : ''}
                {quiz && (
                  <span className="ml-1">
                    ({quiz.correct}/{quiz.total})
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      </Section>

      <Section title="错题本与薄弱知识点分析">
        {weakTopics.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5 text-xs">
            <span className="font-semibold text-slate-500">高频薄弱点：</span>
            {weakTopics.map((item) => (
              <span
                key={item.topic}
                className="rounded-full bg-rose-100 px-2.5 py-0.5 font-medium text-rose-800 dark:bg-rose-950 dark:text-rose-200"
              >
                {item.topic} × {item.count}
              </span>
            ))}
          </div>
        )}
        {wrongQuestions.length === 0 ? (
          <p className="text-sm text-slate-500">
            目前没有错题记录。完成课程或终端考试后，答错题目会自动收集到这里。
          </p>
        ) : (
          <ul className="space-y-2 text-xs">
            {wrongQuestions.map((item) => (
              <li
                key={item.id}
                className={`rounded-lg border p-3 ${
                  item.reviewed
                    ? 'border-slate-200 opacity-60 dark:border-slate-800'
                    : 'border-rose-200 bg-rose-50/40 dark:border-rose-900 dark:bg-rose-950/20'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">
                    [{item.topic}] {item.questionZh}
                  </span>
                  <div className="flex gap-2">
                    {!item.reviewed && (
                      <button
                        type="button"
                        onClick={() => markWrongQuestionReviewed(item.id)}
                        className="rounded bg-emerald-600 px-2 py-0.5 text-white hover:bg-emerald-700"
                      >
                        标记已复习
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeWrongQuestion(item.id)}
                      className="rounded border border-slate-300 px-2 py-0.5 hover:bg-slate-100 dark:border-slate-700"
                    >
                      移除
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  你的作答：{item.userAnswerSummary} ｜ 参考答案：
                  <strong>{item.correctAnswerSummary}</strong>
                </p>
                <p className="mt-1 text-slate-500">解析：{item.explanationZh}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="自定义复习计划">
        {reviewPlan.length === 0 ? (
          <p className="text-sm text-slate-500">
            暂无复习计划，可在首页“自定义复习计划”快速添加。
          </p>
        ) : (
          <ul className="space-y-1.5 text-xs">
            {reviewPlan.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 dark:border-slate-800"
              >
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => toggleReviewPlanItem(item.id)}
                  />
                  <span className={item.completed ? 'text-slate-400 line-through' : ''}>
                    {item.title}（{item.topic}）
                  </span>
                </label>
                <div className="flex items-center gap-2">
                  <Link
                    to={item.targetRoute}
                    className="text-sky-600 hover:underline dark:text-sky-400"
                  >
                    前往学习
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeReviewPlanItem(item.id)}
                    className="text-slate-400 hover:text-red-500"
                  >
                    删除
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="数据管理">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            导出学习数据
          </button>
          <button
            type="button"
            onClick={handleImportClick}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            导入学习数据
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          <button
            type="button"
            onClick={handleReset}
            className="rounded-md border border-red-400 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-950"
          >
            重置学习数据
          </button>
        </div>
      </Section>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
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
