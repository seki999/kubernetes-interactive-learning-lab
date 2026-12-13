import { useState } from 'react'
import {
  progressEngine,
  quizEngine,
  type QuizEvaluationSummary,
  type QuizUserAnswer,
  type RichQuizQuestion,
} from '@/teaching'

interface RichQuizPanelProps {
  moduleId: string
  questions: RichQuizQuestion[]
  onEvaluated?: (summary: QuizEvaluationSummary) => void
}

const QUESTION_TYPE_LABELS: Record<RichQuizQuestion['type'], string> = {
  single: '单选题',
  multiple: '多选题',
  boolean: '判断题',
  command: '命令输入题',
  'yaml-fill': 'YAML 填空题',
  'fault-analysis': '故障分析题',
  'component-relation': '组件关系题',
  'state-verify': '集群状态验证题',
}

export function RichQuizPanel({ moduleId, questions, onEvaluated }: RichQuizPanelProps) {
  const [answers, setAnswers] = useState<Record<string, QuizUserAnswer>>({})
  const [summary, setSummary] = useState<QuizEvaluationSummary | null>(null)

  const handleSubmit = () => {
    const result = quizEngine.evaluateQuiz(moduleId, questions, answers)
    setSummary(result)
    if (result.wrongRecords.length > 0) {
      progressEngine.recordWrongQuestions(result.wrongRecords)
    }
    onEvaluated?.(result)
  }

  const handleReset = () => {
    setAnswers({})
    setSummary(null)
  }

  return (
    <div className="space-y-4">
      {questions.map((question, qIndex) => {
        const evalResult = summary?.results.find((r) => r.questionId === question.id)
        const currentAnswer = answers[question.id]

        return (
          <div
            key={question.id}
            className={`rounded-lg border p-3.5 text-sm ${
              evalResult
                ? evalResult.passed
                  ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/20'
                  : 'border-red-300 bg-red-50/40 dark:border-red-800 dark:bg-red-950/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {QUESTION_TYPE_LABELS[question.type]}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                知识点：{question.topic}
              </span>
            </div>

            <p className="mt-2 font-medium text-slate-900 dark:text-slate-100">
              {qIndex + 1}. {question.questionZh}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {question.questionEn}
            </p>

            {/* Single / Boolean / Fault Analysis / Component Relation */}
            {(question.type === 'single' ||
              question.type === 'boolean' ||
              question.type === 'fault-analysis' ||
              question.type === 'component-relation') && (
              <div className="mt-2 space-y-1.5">
                {(question.options ?? []).map((option, optIdx) => {
                  const selected =
                    currentAnswer &&
                    'selectedIndex' in currentAnswer &&
                    currentAnswer.selectedIndex === optIdx
                  return (
                    <label
                      key={optIdx}
                      className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-2.5 py-1.5 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60"
                    >
                      <input
                        type="radio"
                        name={`rich-quiz-${moduleId}-${question.id}`}
                        checked={Boolean(selected)}
                        disabled={Boolean(summary)}
                        onChange={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [question.id]: {
                              type: question.type as
                                | 'single'
                                | 'boolean'
                                | 'fault-analysis'
                                | 'component-relation',
                              selectedIndex: optIdx,
                            },
                          }))
                        }
                      />
                      <span>{option}</span>
                    </label>
                  )
                })}
              </div>
            )}

            {/* Multiple Choice */}
            {question.type === 'multiple' && (
              <div className="mt-2 space-y-1.5">
                {(question.options ?? []).map((option, optIdx) => {
                  const selectedList =
                    currentAnswer?.type === 'multiple'
                      ? currentAnswer.selectedIndices
                      : []
                  const checked = selectedList.includes(optIdx)
                  return (
                    <label
                      key={optIdx}
                      className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-2.5 py-1.5 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={Boolean(summary)}
                        onChange={() => {
                          const next = checked
                            ? selectedList.filter((i) => i !== optIdx)
                            : [...selectedList, optIdx]
                          setAnswers((prev) => ({
                            ...prev,
                            [question.id]: { type: 'multiple', selectedIndices: next },
                          }))
                        }}
                      />
                      <span>{option}</span>
                    </label>
                  )
                })}
              </div>
            )}

            {/* Command Input */}
            {question.type === 'command' && (
              <div className="mt-2">
                <input
                  type="text"
                  aria-label={`命令输入 ${question.id}`}
                  disabled={Boolean(summary)}
                  value={currentAnswer?.type === 'command' ? currentAnswer.command : ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [question.id]: { type: 'command', command: e.target.value },
                    }))
                  }
                  placeholder="请输入等价的 kubectl 命令，例如 kubectl get pods"
                  className="w-full rounded-md border border-slate-300 bg-slate-900 px-3 py-2 font-mono text-xs text-sky-300 placeholder:text-slate-500 dark:border-slate-700"
                />
              </div>
            )}

            {/* YAML Fill */}
            {question.type === 'yaml-fill' && (
              <div className="mt-2 space-y-2">
                {question.yamlTemplate && (
                  <pre className="overflow-x-auto rounded-md bg-slate-900 p-2.5 font-mono text-xs text-slate-100">
                    {question.yamlTemplate}
                  </pre>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  {(question.expectedFillValues ?? []).map((_, blankIdx) => {
                    const values =
                      currentAnswer?.type === 'yaml-fill' ? currentAnswer.values : []
                    return (
                      <input
                        key={blankIdx}
                        type="text"
                        disabled={Boolean(summary)}
                        value={values[blankIdx] ?? ''}
                        onChange={(e) => {
                          const next = [...values]
                          next[blankIdx] = e.target.value
                          setAnswers((prev) => ({
                            ...prev,
                            [question.id]: { type: 'yaml-fill', values: next },
                          }))
                        }}
                        placeholder={`填空 #${blankIdx + 1}`}
                        className="rounded-md border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs dark:border-slate-700"
                      />
                    )
                  })}
                </div>
              </div>
            )}

            {/* State Verify */}
            {question.type === 'state-verify' && (
              <div className="mt-2 rounded-md bg-slate-100 p-2.5 text-xs dark:bg-slate-800">
                <p>
                  说明：
                  {question.verifyHintZh ??
                    '在终端或 YAML 实验室完成目标资源操作后提交检查。'}
                </p>
                <label className="mt-1.5 flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={Boolean(summary)}
                    checked={
                      currentAnswer?.type === 'state-verify' && currentAnswer.checked
                    }
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [question.id]: {
                          type: 'state-verify',
                          checked: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>我已在虚拟集群中完成操作，提交时读取真实集群状态验证</span>
                </label>
              </div>
            )}

            {/* Feedback after submit */}
            {evalResult && (
              <div className="mt-2.5 border-t border-slate-200 pt-2 text-xs dark:border-slate-700">
                <p
                  className={
                    evalResult.passed
                      ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                      : 'font-semibold text-red-700 dark:text-red-300'
                  }
                >
                  {evalResult.passed ? '✓ 回答正确' : '✗ 回答有误（已记入错题本）'}
                </p>
                {!evalResult.passed && (
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    参考答案：{evalResult.correctAnswerSummary}
                  </p>
                )}
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  解析：{evalResult.explanationZh}
                </p>
              </div>
            )}
          </div>
        )
      })}

      <div className="flex flex-wrap items-center gap-3">
        {!summary ? (
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-md bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            提交知识检查
          </button>
        ) : (
          <>
            <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm dark:border-sky-800 dark:bg-sky-950/40">
              得分：<strong>{summary.correct}</strong> / {summary.total}（
              {summary.percentage}%）
              {summary.reviewAdviceZh.map((advice, idx) => (
                <p key={idx} className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {advice}
                </p>
              ))}
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              重新作答
            </button>
          </>
        )}
      </div>
    </div>
  )
}
