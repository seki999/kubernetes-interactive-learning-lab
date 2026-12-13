import { useEtcdStore } from '@/kubernetes/api-server/store'
import { emitTeachingEvent } from '../teachingEventBus'
import { isEquivalentKubectlCommand } from './PracticeEngine'
import type { RichQuizQuestion, WrongQuestionRecord } from '../types'

export type QuizUserAnswer =
  | {
      type: 'single' | 'boolean' | 'fault-analysis' | 'component-relation'
      selectedIndex: number
    }
  | { type: 'multiple'; selectedIndices: number[] }
  | { type: 'command'; command: string }
  | { type: 'yaml-fill'; values: string[] }
  | { type: 'state-verify'; checked: boolean }

export interface EvaluatedQuestionResult {
  questionId: string
  passed: boolean
  userAnswerSummary: string
  correctAnswerSummary: string
  explanationZh: string
  explanationEn: string
}

export interface QuizEvaluationSummary {
  correct: number
  total: number
  percentage: number
  results: EvaluatedQuestionResult[]
  wrongRecords: WrongQuestionRecord[]
  reviewAdviceZh: string[]
}

/**
 * QuizEngine: evaluates all 8 required question types (single, multiple, boolean,
 * command, yaml-fill, fault-analysis, component-relation, state-verify) and produces
 * wrong-question records and targeted review advice.
 */
export class QuizEngine {
  evaluateQuestion(
    question: RichQuizQuestion,
    answer: QuizUserAnswer | undefined
  ): EvaluatedQuestionResult {
    switch (question.type) {
      case 'single':
      case 'boolean':
      case 'fault-analysis':
      case 'component-relation': {
        const selected = answer && 'selectedIndex' in answer ? answer.selectedIndex : -1
        const expected = question.correctIndex ?? 0
        const passed = selected === expected
        return {
          questionId: question.id,
          passed,
          userAnswerSummary:
            selected >= 0
              ? (question.options?.[selected] ?? `选项 ${selected + 1}`)
              : '未作答',
          correctAnswerSummary: question.options?.[expected] ?? `选项 ${expected + 1}`,
          explanationZh: question.explanationZh,
          explanationEn: question.explanationEn,
        }
      }

      case 'multiple': {
        const selected =
          answer && answer.type === 'multiple'
            ? [...new Set(answer.selectedIndices)].sort((a, b) => a - b)
            : []
        const expected = [...new Set(question.correctIndices ?? [])].sort((a, b) => a - b)
        const passed =
          selected.length === expected.length &&
          selected.every((value, idx) => value === expected[idx])
        return {
          questionId: question.id,
          passed,
          userAnswerSummary:
            selected.length > 0
              ? selected.map((idx) => question.options?.[idx] ?? `#${idx + 1}`).join('、')
              : '未作答',
          correctAnswerSummary: expected
            .map((idx) => question.options?.[idx] ?? `#${idx + 1}`)
            .join('、'),
          explanationZh: question.explanationZh,
          explanationEn: question.explanationEn,
        }
      }

      case 'command': {
        const command = answer && answer.type === 'command' ? answer.command.trim() : ''
        const accepted = question.acceptedCommands ?? []
        const passed = command.length > 0 && isEquivalentKubectlCommand(command, accepted)
        return {
          questionId: question.id,
          passed,
          userAnswerSummary: command || '未输入命令',
          correctAnswerSummary: accepted[0] ?? '',
          explanationZh: question.explanationZh,
          explanationEn: question.explanationEn,
        }
      }

      case 'yaml-fill': {
        const values = answer && answer.type === 'yaml-fill' ? answer.values : []
        const expected = question.expectedFillValues ?? []
        const passed =
          expected.length > 0 &&
          expected.every(
            (target, idx) =>
              (values[idx] ?? '').trim().toLowerCase() === target.trim().toLowerCase()
          )
        return {
          questionId: question.id,
          passed,
          userAnswerSummary:
            values.length > 0 ? values.map((v) => v || '(空)').join(' / ') : '未填写',
          correctAnswerSummary: expected.join(' / '),
          explanationZh: question.explanationZh,
          explanationEn: question.explanationEn,
        }
      }

      case 'state-verify': {
        const resources = Object.values(useEtcdStore.getState().resources)
        const passed = question.verifyCluster ? question.verifyCluster(resources) : false
        return {
          questionId: question.id,
          passed,
          userAnswerSummary: passed ? '虚拟集群状态已达标' : '当前虚拟集群状态尚未达标',
          correctAnswerSummary: question.verifyHintZh ?? '在虚拟集群中完成目标资源配置',
          explanationZh: question.explanationZh,
          explanationEn: question.explanationEn,
        }
      }
    }
  }

  evaluateQuiz(
    moduleId: string,
    questions: RichQuizQuestion[],
    answers: Record<string, QuizUserAnswer>
  ): QuizEvaluationSummary {
    const results = questions.map((question) =>
      this.evaluateQuestion(question, answers[question.id])
    )
    const correct = results.filter((item) => item.passed).length
    const total = questions.length
    const percentage = total === 0 ? 100 : Math.round((correct / total) * 100)
    const now = new Date().toISOString()

    const wrongRecords: WrongQuestionRecord[] = []
    const weakTopics = new Set<string>()

    results.forEach((result, index) => {
      if (!result.passed) {
        const question = questions[index]
        weakTopics.add(question.topic)
        wrongRecords.push({
          id: `${moduleId}:${question.id}`,
          questionId: question.id,
          courseOrModuleId: moduleId,
          topic: question.topic,
          questionType: question.type,
          questionZh: question.questionZh,
          userAnswerSummary: result.userAnswerSummary,
          correctAnswerSummary: result.correctAnswerSummary,
          explanationZh: question.explanationZh,
          recordedAt: now,
          reviewed: false,
        })
      }
    })

    const reviewAdviceZh: string[] =
      wrongRecords.length === 0
        ? ['本模块知识检查全部通过！建议前往终端或 3D 集群进行综合实战巩固。']
        : [
            `建议重点复习以下知识点：${[...weakTopics].join('、')}。`,
            '可以重播 Alex 与 Ken 的原理对话，并在 YAML 实验室 / kubectl 终端复现对应场景。',
          ]

    emitTeachingEvent({
      type: 'QUIZ_EVALUATED',
      payload: {
        moduleId,
        correct,
        total,
        wrongCount: wrongRecords.length,
      },
    })

    return {
      correct,
      total,
      percentage,
      results,
      wrongRecords,
      reviewAdviceZh,
    }
  }
}

export const quizEngine = new QuizEngine()
