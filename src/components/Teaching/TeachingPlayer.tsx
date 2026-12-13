import { useEffect, useRef, useState } from 'react'
import {
  SPEAKERS,
  practiceEngine,
  useTeachingStore,
  type PracticeVerificationResult,
  type SubtitleMode,
  type TeachingLanguage,
  type TeachingScript,
  type TeachingStep,
} from '@/teaching'

interface TeachingPlayerProps {
  script: TeachingScript
  /** Optional callback when user clicks "run command" on a step with a command. */
  onRunCommand?: (command: string) => void
  /** Optional callback when step changes (for syncing local page state). */
  onStepChange?: (step: TeachingStep, index: number) => void
  /** Compact mode for side panels (Cluster / Terminal / YAML / Traces). */
  compact?: boolean
  /** Start from a specific step instead of bookmark. */
  initialStepIndex?: number
  /** Whether to stop speech when this player unmounts. Default true. */
  stopOnUnmount?: boolean
}

const PHASE_LABELS: Record<TeachingStep['phase'], string> = {
  scenario: '实际场景',
  question: 'Ken 提问',
  principle: '核心原理',
  demo: '动态演示',
  followup: '深入追问',
  'deep-dive': '底层机制与避坑',
  practice: '动手实践',
  summary: '知识总结',
}

export function TeachingPlayer({
  script,
  onRunCommand,
  onStepChange,
  compact = false,
  initialStepIndex,
  stopOnUnmount = true,
}: TeachingPlayerProps) {
  const loadedScript = useTeachingStore((s) => s.script)
  const stepIndex = useTeachingStore((s) => s.stepIndex)
  const currentStep = useTeachingStore((s) => s.currentStep)
  const isPlaying = useTeachingStore((s) => s.isPlaying)
  const isPaused = useTeachingStore((s) => s.isPaused)
  const autoPlay = useTeachingStore((s) => s.autoPlay)
  const rate = useTeachingStore((s) => s.rate)
  const language = useTeachingStore((s) => s.language)
  const subtitleMode = useTeachingStore((s) => s.subtitleMode)
  const alexVoiceURI = useTeachingStore((s) => s.alexVoiceURI)
  const kenVoiceURI = useTeachingStore((s) => s.kenVoiceURI)
  const availableVoices = useTeachingStore((s) => s.availableVoices)
  const speechSupported = useTeachingStore((s) => s.speechSupported)
  const fallbackMessage = useTeachingStore((s) => s.fallbackMessage)

  const loadScript = useTeachingStore((s) => s.loadScript)
  const play = useTeachingStore((s) => s.play)
  const pause = useTeachingStore((s) => s.pause)
  const resume = useTeachingStore((s) => s.resume)
  const stop = useTeachingStore((s) => s.stop)
  const goToStep = useTeachingStore((s) => s.goToStep)
  const nextStep = useTeachingStore((s) => s.nextStep)
  const prevStep = useTeachingStore((s) => s.prevStep)
  const nextTopic = useTeachingStore((s) => s.nextTopic)
  const prevTopic = useTeachingStore((s) => s.prevTopic)
  const setAutoPlay = useTeachingStore((s) => s.setAutoPlay)
  const setRate = useTeachingStore((s) => s.setRate)
  const setLanguage = useTeachingStore((s) => s.setLanguage)
  const setSubtitleMode = useTeachingStore((s) => s.setSubtitleMode)
  const setAlexVoiceURI = useTeachingStore((s) => s.setAlexVoiceURI)
  const setKenVoiceURI = useTeachingStore((s) => s.setKenVoiceURI)
  const refreshVoices = useTeachingStore((s) => s.refreshVoices)

  const [showVoiceSettings, setShowVoiceSettings] = useState(false)
  const [showTranscript, setShowTranscript] = useState(!compact)
  const [practiceState, setPracticeState] = useState<{
    stepId: string
    result: PracticeVerificationResult
  } | null>(null)
  const activeLineRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    loadScript(script, initialStepIndex)
    refreshVoices()
  }, [script, initialStepIndex, loadScript, refreshVoices])

  useEffect(() => {
    return () => {
      if (stopOnUnmount) {
        useTeachingStore.getState().stop()
      }
    }
  }, [stopOnUnmount])

  const isSameScript = loadedScript?.id === script.id
  const activeStep = isSameScript ? currentStep : (script.steps[0] ?? null)
  const activeIndex = isSameScript ? stepIndex : 0
  const totalSteps = script.steps.length
  const progressPercent =
    totalSteps > 0 ? Math.round(((activeIndex + 1) / totalSteps) * 100) : 0

  useEffect(() => {
    if (isSameScript && activeStep) {
      onStepChange?.(activeStep, activeIndex)
    }
  }, [isSameScript, activeStep, activeIndex, onStepChange])

  useEffect(() => {
    if (showTranscript && typeof activeLineRef.current?.scrollIntoView === 'function') {
      activeLineRef.current.scrollIntoView({ block: 'nearest' })
    }
  }, [activeStep?.id, showTranscript])

  if (!activeStep) return null

  const speaker = SPEAKERS[activeStep.speaker]
  const practiceResult =
    practiceState?.stepId === activeStep.id ? practiceState.result : null

  const handleVerifyPractice = () => {
    if (!activeStep.practiceTask) return
    const result = practiceEngine.verify(activeStep.practiceTask)
    setPracticeState({ stepId: activeStep.id, result })
  }

  return (
    <section
      aria-label="双人语音教学播放器"
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
              Alex &amp; Ken 双人讲解
            </span>
            <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
              {script.title}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            知识点：{activeStep.topic} · {PHASE_LABELS[activeStep.phase]}（第{' '}
            {activeIndex + 1}/{totalSteps} 句 · {progressPercent}%）
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            {showTranscript ? '隐藏文稿' : '展开文稿'}
          </button>
          <button
            type="button"
            onClick={() => {
              refreshVoices()
              setShowVoiceSettings((prev) => !prev)
            }}
            className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            语音设置
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Transport Controls */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {!isPlaying && !isPaused ? (
          <button
            type="button"
            onClick={play}
            className="rounded-md bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-700"
          >
            ▶ 播放朗读
          </button>
        ) : isPaused ? (
          <button
            type="button"
            onClick={resume}
            className="rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
          >
            ▶ 继续
          </button>
        ) : (
          <button
            type="button"
            onClick={pause}
            className="rounded-md bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
          >
            ⏸ 暂停
          </button>
        )}
        <button
          type="button"
          onClick={stop}
          className="rounded-md border border-slate-300 px-2.5 py-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          ■ 停止
        </button>
        <button
          type="button"
          onClick={prevTopic}
          title="上一个知识点"
          className="rounded-md border border-slate-300 px-2 py-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          ⏮ 上一知识点
        </button>
        <button
          type="button"
          onClick={prevStep}
          disabled={activeIndex <= 0}
          className="rounded-md border border-slate-300 px-2 py-1.5 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          ← 上一句
        </button>
        <button
          type="button"
          onClick={nextStep}
          disabled={activeIndex >= totalSteps - 1}
          className="rounded-md border border-slate-300 px-2 py-1.5 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          下一句 →
        </button>
        <button
          type="button"
          onClick={nextTopic}
          title="下一个知识点"
          className="rounded-md border border-slate-300 px-2 py-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          下一知识点 ⏭
        </button>

        <label className="ml-auto flex items-center gap-1 text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={autoPlay}
            onChange={(e) => setAutoPlay(e.target.checked)}
          />
          自动连播
        </label>
      </div>

      {/* Quick language / subtitle / speed pill bars (button-based to avoid polluting page combobox queries) */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-1">
          <span>语音:</span>
          {(['zh', 'en', 'bilingual'] as TeachingLanguage[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`rounded px-1.5 py-0.5 ${
                language === lang
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'
              }`}
            >
              {lang === 'zh' ? '中文' : lang === 'en' ? 'EN' : '双语'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <span>字幕:</span>
          {(['zh', 'en', 'bilingual', 'off'] as SubtitleMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSubtitleMode(mode)}
              className={`rounded px-1.5 py-0.5 ${
                subtitleMode === mode
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'
              }`}
            >
              {mode === 'zh'
                ? '中文'
                : mode === 'en'
                  ? '英文'
                  : mode === 'bilingual'
                    ? '双语'
                    : '关'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <span>语速:</span>
          {[0.8, 1, 1.25, 1.5].map((speed) => (
            <button
              key={speed}
              type="button"
              onClick={() => setRate(speed)}
              className={`rounded px-1.5 py-0.5 ${
                rate === speed
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'
              }`}
            >
              {speed}x
            </button>
          ))}
        </div>
      </div>

      {/* Collapsible per-speaker voice selector */}
      {showVoiceSettings && (
        <div className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs sm:grid-cols-2 dark:border-slate-700 dark:bg-slate-800/60">
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-sky-700 dark:text-sky-300">
              Alex（资深架构师）语音
            </span>
            <select
              aria-label="Alex 语音选择"
              value={alexVoiceURI}
              onChange={(e) => setAlexVoiceURI(e.target.value)}
              className="rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-900"
            >
              <option value="">自动匹配默认语音</option>
              {availableVoices.map((voice) => (
                <option key={`alex-${voice.voiceURI}`} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-violet-700 dark:text-violet-300">
              Ken（软件工程师）语音
            </span>
            <select
              aria-label="Ken 语音选择"
              value={kenVoiceURI}
              onChange={(e) => setKenVoiceURI(e.target.value)}
              className="rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-900"
            >
              <option value="">自动匹配默认语音</option>
              {availableVoices.map((voice) => (
                <option key={`ken-${voice.voiceURI}`} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Fallback notice */}
      {(!speechSupported || fallbackMessage) && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {fallbackMessage ??
            '当前环境未启用浏览器语音合成（Web Speech API），已自动降级为文字同步教学模式，可点击“下一句”手动推进。'}
        </div>
      )}

      {/* Active Subtitle Card */}
      {subtitleMode !== 'off' && (
        <div
          className="rounded-lg border-l-4 bg-slate-50 p-3 dark:bg-slate-800/70"
          style={{ borderLeftColor: speaker.avatarColor }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: speaker.avatarColor }}
              >
                {speaker.name[0]}
              </span>
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {speaker.name}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {speaker.titleZh}
              </span>
            </div>
            {activeStep.highlightComponents.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {activeStep.highlightComponents.map((comp) => (
                  <span
                    key={comp}
                    className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-sky-800 dark:bg-sky-900/60 dark:text-sky-200"
                  >
                    3D: {comp}
                  </span>
                ))}
              </div>
            )}
          </div>

          {(subtitleMode === 'zh' || subtitleMode === 'bilingual') && (
            <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {activeStep.zh}
            </p>
          )}
          {(subtitleMode === 'en' || subtitleMode === 'bilingual') && (
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {activeStep.en}
            </p>
          )}

          {activeStep.command && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-sky-300">
              <code className="break-all">$ {activeStep.command}</code>
              {onRunCommand && (
                <button
                  type="button"
                  onClick={() => onRunCommand(activeStep.command!)}
                  className="shrink-0 rounded bg-sky-600 px-2 py-0.5 font-sans text-[11px] font-semibold text-white hover:bg-sky-500"
                >
                  执行演示命令
                </button>
              )}
            </div>
          )}

          {activeStep.yamlLines && (
            <p className="mt-1.5 text-[11px] text-indigo-600 dark:text-indigo-400">
              同步高亮 YAML 第 {activeStep.yamlLines[0]}–{activeStep.yamlLines[1]} 行
            </p>
          )}
        </div>
      )}

      {/* Interactive Practice Box if current step includes a task */}
      {activeStep.practiceTask && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs dark:border-emerald-900 dark:bg-emerald-950/30">
          <p className="font-semibold text-emerald-800 dark:text-emerald-300">
            动手实践任务
          </p>
          <p className="mt-1 text-slate-700 dark:text-slate-200">
            {activeStep.practiceTask.promptZh}
          </p>
          {activeStep.practiceTask.suggestedCommand && (
            <p className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
              参考命令：{activeStep.practiceTask.suggestedCommand}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {activeStep.practiceTask.suggestedCommand && onRunCommand && (
              <button
                type="button"
                onClick={() => onRunCommand(activeStep.practiceTask!.suggestedCommand!)}
                className="rounded bg-slate-800 px-2.5 py-1 font-medium text-white hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                在模拟器中试跑
              </button>
            )}
            <button
              type="button"
              onClick={handleVerifyPractice}
              className="rounded bg-emerald-600 px-2.5 py-1 font-medium text-white hover:bg-emerald-700"
            >
              验证集群真实状态
            </button>
          </div>
          {practiceResult && (
            <p
              className={`mt-1.5 font-medium ${
                practiceResult.passed
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {practiceResult.passed ? '✓ ' : '⚠ '}
              {practiceResult.messageZh}
            </p>
          )}
        </div>
      )}

      {/* Honest Simulation Scope Banner */}
      {script.simulationScopeNoteZh && (
        <p className="rounded bg-slate-100 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-slate-800/80 dark:text-slate-400">
          <strong>模拟范围说明：</strong>
          {script.simulationScopeNoteZh}
        </p>
      )}

      {/* Scrollable Transcript */}
      {showTranscript && (
        <div className="max-h-56 space-y-1 overflow-auto rounded-lg border border-slate-200 p-2 dark:border-slate-800">
          {script.steps.map((step, index) => {
            const isActive = index === activeIndex
            const stepSpeaker = SPEAKERS[step.speaker]
            return (
              <button
                key={step.id}
                ref={isActive ? activeLineRef : undefined}
                type="button"
                onClick={() => goToStep(index, isPlaying)}
                className={`w-full rounded-md px-2.5 py-2 text-left text-xs transition ${
                  isActive
                    ? 'border border-sky-400 bg-sky-50 dark:border-sky-700 dark:bg-sky-950/60'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-semibold"
                    style={{ color: stepSpeaker.avatarColor }}
                  >
                    {stepSpeaker.name}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {PHASE_LABELS[step.phase]} · #{index + 1}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-slate-700 dark:text-slate-200">
                  {step.zh}
                </p>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
