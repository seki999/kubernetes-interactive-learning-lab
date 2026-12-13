import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  KubectlTerminal,
  type ExecutedTerminalCommand,
  type KubectlTerminalHandle,
} from '@/components/Terminal/KubectlTerminal'
import { TeachingPlayer } from '@/components/Teaching/TeachingPlayer'
import { Cluster3DView } from '@/components/Cluster3D/Cluster3DView'
import { ResizableSplitPane } from '@/components/Layout/ResizableSplitPane'
import {
  TERMINAL_COMMAND_GUIDES,
  TERMINAL_COMMAND_SCRIPTS,
} from '@/data/teaching/terminalCommandScripts'
import { useEtcdStore } from '@/kubernetes/api-server/store'
import {
  highlightEngine,
  practiceEngine,
  progressEngine,
  sceneEngine,
  type PracticeVerificationResult,
  type TeachingPracticeTask,
} from '@/teaching'

type TerminalMode = 'teach' | 'guided' | 'solo' | 'exam'

interface TerminalExamChallenge {
  id: string
  title: string
  objectiveZh: string
  task: TeachingPracticeTask
}

const EXAM_CHALLENGES: TerminalExamChallenge[] = [
  {
    id: 'exam-1-ns',
    title: '任务 1：创建逻辑命名空间',
    objectiveZh: '通过 kubectl 命令创建一个名为 exam-prod 的 Namespace。',
    task: {
      id: 'exam-1-ns',
      promptZh: '创建名为 exam-prod 的 Namespace',
      promptEn: 'Create a Namespace named exam-prod',
      acceptedCommandPatterns: [
        'kubectl create namespace exam-prod',
        'kubectl create ns exam-prod',
      ],
      verifyState: ({ resources }) => {
        const ok = resources.some(
          (r) => r.kind === 'Namespace' && r.metadata.name === 'exam-prod'
        )
        return ok
          ? {
              passed: true,
              messageZh: '已检测到 Namespace exam-prod 真实存在于虚拟集群！',
              messageEn: 'Namespace exam-prod verified in virtual cluster!',
            }
          : {
              passed: false,
              messageZh:
                '尚未检测到 Namespace exam-prod，请使用 kubectl create namespace exam-prod。',
              messageEn: 'Namespace exam-prod not found yet.',
            }
      },
    },
  },
  {
    id: 'exam-2-deploy',
    title: '任务 2：部署无状态应用',
    objectiveZh:
      '在 default 或 exam-prod 命名空间创建一个名为 exam-web 的 Deployment（镜像 nginx:1.27，至少 2 副本）。',
    task: {
      id: 'exam-2-deploy',
      promptZh: '创建 Deployment exam-web（replicas >= 2）',
      promptEn: 'Create Deployment exam-web with replicas >= 2',
      verifyState: ({ resources }) => {
        const ok = resources.some(
          (r) =>
            r.kind === 'Deployment' &&
            r.metadata.name === 'exam-web' &&
            r.spec.replicas >= 2
        )
        return ok
          ? {
              passed: true,
              messageZh: '已检测到 Deployment exam-web 且副本数 >= 2！',
              messageEn: 'Deployment exam-web verified with replicas >= 2!',
            }
          : {
              passed: false,
              messageZh:
                '尚未检测到 replicas >= 2 的 Deployment exam-web（可用 create deployment + scale）。',
              messageEn: 'Deployment exam-web with replicas >= 2 not found yet.',
            }
      },
    },
  },
  {
    id: 'exam-3-expose',
    title: '任务 3：暴露稳定服务入口',
    objectiveZh:
      '为 exam-web 创建一个 Service（可通过 kubectl expose deployment exam-web --port=80）。',
    task: {
      id: 'exam-3-expose',
      promptZh: '为 exam-web 暴露 Service',
      promptEn: 'Expose exam-web via a Service',
      verifyState: ({ resources }) => {
        const ok = resources.some(
          (r) =>
            r.kind === 'Service' &&
            (r.metadata.name === 'exam-web' || r.spec.selector?.app === 'exam-web')
        )
        return ok
          ? {
              passed: true,
              messageZh: '已检测到指向 exam-web 的 Service！',
              messageEn: 'Service for exam-web verified!',
            }
          : {
              passed: false,
              messageZh: '尚未检测到 exam-web 对应的 Service。',
              messageEn: 'Service for exam-web not found yet.',
            }
      },
    },
  },
  {
    id: 'exam-4-label',
    title: '任务 4：节点打标',
    objectiveZh: '给 node-1 添加标签 env=exam（使用 kubectl label）。',
    task: {
      id: 'exam-4-label',
      promptZh: '为 node-1 添加标签 env=exam',
      promptEn: 'Label node-1 with env=exam',
      verifyState: ({ resources }) => {
        const ok = resources.some(
          (r) =>
            r.kind === 'Node' &&
            r.metadata.name === 'node-1' &&
            r.metadata.labels?.env === 'exam'
        )
        return ok
          ? {
              passed: true,
              messageZh: 'node-1 已带有真实标签 env=exam！',
              messageEn: 'Label env=exam verified on node-1!',
            }
          : {
              passed: false,
              messageZh: 'node-1 尚未包含标签 env=exam。',
              messageEn: 'Label env=exam not yet present on node-1.',
            }
      },
    },
  },
]

export function TerminalPage() {
  const terminalRef = useRef<KubectlTerminalHandle>(null)
  const [mode, setMode] = useState<TerminalMode>('teach')
  const [selectedCmd, setSelectedCmd] = useState<string>('get')
  const [lastExecuted, setLastExecuted] = useState<ExecutedTerminalCommand | null>(null)
  const [practiceFeedback, setPracticeFeedback] =
    useState<PracticeVerificationResult | null>(null)
  const [examResults, setExamResults] = useState<
    Record<string, PracticeVerificationResult>
  >({})
  const [showMini3D, setShowMini3D] = useState(true)

  useEffect(() => {
    progressEngine.recordSession({
      route: '/terminal',
      title: 'kubectl 交互实战终端',
    })
  }, [])

  const activeGuide = useMemo(
    () =>
      TERMINAL_COMMAND_GUIDES.find((g) => g.subcommand === selectedCmd) ??
      TERMINAL_COMMAND_GUIDES[0],
    [selectedCmd]
  )
  const activeScript = TERMINAL_COMMAND_SCRIPTS[activeGuide.subcommand]

  const handleCommandExecuted = useCallback(
    (event: ExecutedTerminalCommand) => {
      setLastExecuted(event)

      // Drive immediate 3D spotlight + camera framing for the executed command's affected components
      const tokens = event.command.trim().split(/\s+/)
      const sub = tokens[0] === 'kubectl' ? tokens[1] : tokens[0]
      const matchedGuide =
        TERMINAL_COMMAND_GUIDES.find((g) => g.subcommand === sub) ?? activeGuide
      highlightEngine.setHighlights({
        components: matchedGuide.archImpactComponents,
        commandText: event.command,
      })
      sceneEngine.triggerAnimation({
        type: 'api-sync',
        targetComponents: matchedGuide.archImpactComponents,
        labelZh: `执行 ${event.command.slice(0, 32)}`,
      })

      if (mode === 'guided' || mode === 'solo') {
        const practiceStep = activeScript.steps.find((s) => s.practiceTask)
        if (practiceStep?.practiceTask) {
          const result = practiceEngine.verify(practiceStep.practiceTask, {
            command: event.command,
            commandOutputLines: event.lines,
            commandIsError: event.isError,
            resources: Object.values(useEtcdStore.getState().resources),
          })
          setPracticeFeedback(result)
          if (result.passed) {
            progressEngine.completeDailyTask('terminal-practice')
          }
        }
      } else if (mode === 'exam') {
        const resources = Object.values(useEtcdStore.getState().resources)
        const updated: Record<string, PracticeVerificationResult> = {}
        EXAM_CHALLENGES.forEach((ch) => {
          updated[ch.id] = practiceEngine.verify(ch.task, {
            command: event.command,
            commandOutputLines: event.lines,
            commandIsError: event.isError,
            resources,
          })
        })
        setExamResults(updated)
      }
    },
    [mode, activeScript, activeGuide]
  )

  const handleEvaluateExam = () => {
    const resources = Object.values(useEtcdStore.getState().resources)
    const next: Record<string, PracticeVerificationResult> = {}
    const wrongRecords = []
    for (const ch of EXAM_CHALLENGES) {
      const res = practiceEngine.verify(ch.task, { resources })
      next[ch.id] = res
      if (!res.passed) {
        wrongRecords.push({
          id: `terminal-exam:${ch.id}`,
          questionId: ch.id,
          courseOrModuleId: 'terminal-exam',
          topic: ch.title,
          questionType: 'command' as const,
          questionZh: ch.objectiveZh,
          userAnswerSummary: '虚拟集群未达成目标状态',
          correctAnswerSummary: ch.task.promptZh,
          explanationZh: res.messageZh,
          recordedAt: new Date().toISOString(),
          reviewed: false,
        })
      }
    }
    setExamResults(next)
    if (wrongRecords.length > 0) {
      progressEngine.recordWrongQuestions(wrongRecords)
    }
  }

  const passedExamCount = Object.values(examResults).filter((r) => r.passed).length

  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5">
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">kubectl 交互终端 · 沉浸式实战</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            覆盖全部 {TERMINAL_COMMAND_GUIDES.length} 条 kubectl
            命令（含双人教学、自动输入演示、跟练、独立练习与实战考试），所有输入由浏览器虚拟集群真实执行并校验。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              ['teach', '教学模式'],
              ['guided', '跟练模式'],
              ['solo', '独立练习'],
              ['exam', '考试模式'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id)
                setPracticeFeedback(null)
              }}
              className={`rounded-md border px-3 py-1.5 font-semibold ${
                mode === id
                  ? 'border-sky-500 bg-sky-600 text-white'
                  : 'border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowMini3D((v) => !v)}
            className="rounded-md border border-slate-300 px-2.5 py-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            {showMini3D ? '隐藏 3D 联动' : '显示 3D 联动'}
          </button>
        </div>
      </div>

      {/* Command Pill Selector across all 26 kubectl commands */}
      {mode !== 'exam' && (
        <div className="flex shrink-0 flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-2 text-xs dark:border-slate-800 dark:bg-slate-900">
          {TERMINAL_COMMAND_GUIDES.map((guide) => (
            <button
              key={guide.subcommand}
              type="button"
              onClick={() => {
                setSelectedCmd(guide.subcommand)
                setPracticeFeedback(null)
              }}
              className={`rounded px-2 py-1 font-mono transition ${
                selectedCmd === guide.subcommand
                  ? 'bg-sky-600 font-semibold text-white'
                  : guide.implemented
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    : 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300'
              }`}
              title={guide.implemented ? guide.purposeZh : '模拟边界说明（未实现）'}
            >
              {guide.subcommand}
              {!guide.implemented && '*'}
            </button>
          ))}
        </div>
      )}

      {/* Top Resizable Split Workspace (~65%): Terminal Left + Draggable Podcast/Practice Inspector Right */}
      <ResizableSplitPane
        storageKey="k8s-lab-split-terminal-podcast-v1"
        defaultRightPercent={48}
        minRightPercent={24}
        maxRightPercent={75}
        className="min-h-[220px] flex-1 overflow-hidden"
        leftClassName="flex min-h-0 flex-col gap-1.5"
        rightClassName="flex min-h-0 flex-col gap-3 overflow-auto pr-1"
        left={
          <>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                实时 xterm.js 终端（支持 Tab 补全 / ↑↓ 历史 / Ctrl+C）
              </span>
              {mode !== 'solo' && mode !== 'exam' && (
                <button
                  type="button"
                  onClick={() => terminalRef.current?.typeAndRun(activeGuide.demoCommand)}
                  className="rounded-md bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-700"
                >
                  ▶ 自动输入演示：{activeGuide.demoCommand}
                </button>
              )}
            </div>

            <div className="min-h-0 flex-1">
              <KubectlTerminal
                ref={terminalRef}
                onCommandExecuted={handleCommandExecuted}
              />
            </div>

            {lastExecuted && (
              <div className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
                    最近执行：$ {lastExecuted.command}
                  </span>
                  <span
                    className={
                      lastExecuted.isError
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    {lastExecuted.isError ? '返回错误或边界提示' : '执行成功'}
                  </span>
                </div>
                {mode === 'teach' && (
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    输出解读：{activeGuide.outputExplainZh}
                  </p>
                )}
              </div>
            )}
          </>
        }
        right={
          <>
            {mode === 'teach' && (
              <>
                <TeachingPlayer
                  script={activeScript}
                  compact
                  onRunCommand={(cmd) => terminalRef.current?.typeAndRun(cmd)}
                />

                <section className="rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold">
                      kubectl {activeGuide.subcommand} 速查卡
                    </h2>
                    {!activeGuide.implemented && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                        模拟器明确未实现
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-slate-700 dark:text-slate-200">
                    <strong>用途：</strong>
                    {activeGuide.purposeZh}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-sky-700 dark:text-sky-300">
                    <strong>语法：</strong>
                    {activeGuide.syntax}
                  </p>
                  {activeGuide.flags.length > 0 && (
                    <div className="mt-2">
                      <strong>常用参数：</strong>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-300">
                        {activeGuide.flags.map((f) => (
                          <li key={f.flag}>
                            <code>{f.flag}</code>：{f.descZh}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p className="mt-2 text-slate-600 dark:text-slate-300">
                    <strong>3D 架构变化：</strong>
                    {activeGuide.archImpactZh}
                  </p>
                  <p className="mt-1 text-red-700 dark:text-red-300">
                    <strong>常见错误：</strong>
                    {activeGuide.commonMistakesZh}
                  </p>
                </section>
              </>
            )}

            {mode === 'guided' && (
              <section className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/50 p-4 text-sm dark:border-sky-900 dark:bg-sky-950/30">
                <h2 className="font-bold">跟练模式：kubectl {activeGuide.subcommand}</h2>
                <p>{activeGuide.practicePromptZh}</p>
                <div className="rounded-md bg-slate-900 p-2.5 font-mono text-xs text-sky-300">
                  参考语法：{activeGuide.syntax}
                  <br />
                  示例命令：{activeGuide.demoCommand}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      terminalRef.current?.typeAndRun(activeGuide.demoCommand)
                    }
                    className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                  >
                    自动填入并演示
                  </button>
                </div>
                {practiceFeedback && (
                  <p
                    className={`rounded-md p-2 text-xs font-semibold ${
                      practiceFeedback.passed
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                    }`}
                  >
                    {practiceFeedback.passed ? '✓ ' : '⚠ '}
                    {practiceFeedback.messageZh}
                  </p>
                )}
              </section>
            )}

            {mode === 'solo' && (
              <section className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-sm dark:border-indigo-900 dark:bg-indigo-950/30">
                <h2 className="font-bold">独立练习模式（无命令提示）</h2>
                <p>{activeGuide.practicePromptZh}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  请在左侧终端独立敲出等价的 kubectl
                  命令，系统将根据真实模拟输出与集群状态自动判定。
                </p>
                {practiceFeedback && (
                  <p
                    className={`rounded-md p-2 text-xs font-semibold ${
                      practiceFeedback.passed
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                    }`}
                  >
                    {practiceFeedback.passed ? '✓ ' : '⚠ '}
                    {practiceFeedback.messageZh}
                  </p>
                )}
              </section>
            )}

            {mode === 'exam' && (
              <section className="space-y-3 rounded-xl border border-emerald-200 bg-white p-4 text-sm dark:border-emerald-900 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold">kubectl 实战考试模式</h2>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                    已通过 {passedExamCount}/{EXAM_CHALLENGES.length}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  在左侧终端完成以下全部真实集群操作（接受任意等价命令），点击“统一交卷验证”由虚拟
                  etcd 实时评分。
                </p>
                <ul className="space-y-2 text-xs">
                  {EXAM_CHALLENGES.map((ch) => {
                    const res = examResults[ch.id]
                    return (
                      <li
                        key={ch.id}
                        className={`rounded-lg border p-2.5 ${
                          res?.passed
                            ? 'border-emerald-400 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/30'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <p className="font-semibold">{ch.title}</p>
                        <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                          {ch.objectiveZh}
                        </p>
                        {res && (
                          <p
                            className={`mt-1 font-medium ${
                              res.passed
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {res.passed ? '✓ ' : '✗ '}
                            {res.messageZh}
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ul>
                <button
                  type="button"
                  onClick={handleEvaluateExam}
                  className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  统一交卷验证真实集群状态
                </button>
              </section>
            )}
          </>
        }
      />

      {/* Bottom Full-Width 3D Architecture Dock (fills bottom 35% of viewport height, 100% width) */}
      {showMini3D && (
        <div className="h-[35%] min-h-[220px] w-full shrink-0">
          <Cluster3DView
            compact
            hidePlayer
            externalHighlights={activeGuide.archImpactComponents}
            heightClassName="h-full"
          />
        </div>
      )}
    </div>
  )
}
