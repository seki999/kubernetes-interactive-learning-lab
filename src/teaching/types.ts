import type { DomainEventType } from '@/simulation/event-bus/eventBus'
import type { KubernetesResource } from '@/types/k8s'

export type SpeakerId = 'alex' | 'ken'

export interface SpeakerProfile {
  id: SpeakerId
  name: string
  titleZh: string
  titleEn: string
  avatarColor: string
  defaultPitch: number
  defaultRateOffset: number
}

export const SPEAKERS: Record<SpeakerId, SpeakerProfile> = {
  ken: {
    id: 'ken',
    name: 'Ken',
    titleZh: '好奇主持人（Speaker 1 / 3）',
    titleEn: 'Curious Host (Speaker 1 / 3)',
    avatarColor: '#7c3aed',
    defaultPitch: 1.08,
    defaultRateOffset: 0.04,
  },
  alex: {
    id: 'alex',
    name: 'Alex',
    titleZh: '风趣云原生专家（Speaker 2 / 4）',
    titleEn: 'Witty Cloud-Native Expert (Speaker 2 / 4)',
    avatarColor: '#0284c7',
    defaultPitch: 0.95,
    defaultRateOffset: 0,
  },
}

export type TeachingLanguage = 'zh' | 'en' | 'bilingual'
export type SubtitleMode = 'zh' | 'en' | 'bilingual' | 'off'

export type TeachingPhase =
  | 'scenario'
  | 'question'
  | 'principle'
  | 'demo'
  | 'followup'
  | 'deep-dive'
  | 'practice'
  | 'summary'

export interface CameraTarget {
  position: [number, number, number]
  lookAt: [number, number, number]
}

export type TeachingAnimationType =
  | 'focus'
  | 'create'
  | 'delete'
  | 'schedule'
  | 'scale'
  | 'self-heal'
  | 'rolling-update'
  | 'rollback'
  | 'traffic-flow'
  | 'api-sync'
  | 'fault-pulse'
  | 'pvc-bind'

export interface TeachingAnimationSpec {
  type: TeachingAnimationType
  sourceComponent?: string
  targetComponent?: string
  targetComponents?: string[]
  labelZh?: string
  labelEn?: string
}

export interface TeachingPracticeTask {
  id: string
  promptZh: string
  promptEn: string
  hintZh?: string
  hintEn?: string
  suggestedCommand?: string
  /** Accepts equivalent kubectl commands or regex patterns when checking command drills. */
  acceptedCommandPatterns?: string[]
  /** Verifies real cluster state in virtual etcd and/or real command output. */
  verifyState?: (context: PracticeVerificationContext) => PracticeVerificationResult
  /** Expected real output substrings when checking terminal command output. */
  expectedOutputIncludes?: string[]
}

export interface PracticeVerificationContext {
  resources: KubernetesResource[]
  command?: string
  commandOutputLines?: string[]
  commandIsError?: boolean
  yamlContent?: string
}

export interface PracticeVerificationResult {
  passed: boolean
  messageZh: string
  messageEn: string
}

export interface TeachingStep {
  id: string
  speaker: SpeakerId
  phase: TeachingPhase
  topic: string
  topicEn?: string
  zh: string
  en: string
  highlightComponents: string[]
  cameraTarget?: CameraTarget
  command?: string
  yamlLines?: [number, number]
  animation?: TeachingAnimationSpec
  practiceTask?: TeachingPracticeTask
  /** Optional real simulator domain event that can advance this step when triggered. */
  waitForEvent?: DomainEventType
  nextStepId?: string
}

export type TeachingCategory =
  'cluster' | 'terminal' | 'yaml' | 'trace' | 'course' | 'lab' | 'fault'

export type RichQuizQuestionType =
  | 'single'
  | 'multiple'
  | 'boolean'
  | 'command'
  | 'yaml-fill'
  | 'fault-analysis'
  | 'component-relation'
  | 'state-verify'

export interface RichQuizQuestion {
  id: string
  type: RichQuizQuestionType
  topic: string
  questionZh: string
  questionEn: string
  options?: string[]
  /** For single, boolean, fault-analysis, component-relation */
  correctIndex?: number
  /** For multiple choice */
  correctIndices?: number[]
  /** For command input questions (accepted equivalent command patterns) */
  acceptedCommands?: string[]
  /** For yaml-fill questions: template with ___ blanks and expected values */
  yamlTemplate?: string
  expectedFillValues?: string[]
  /** For state-verify questions */
  verifyCluster?: (resources: KubernetesResource[]) => boolean
  verifyHintZh?: string
  explanationZh: string
  explanationEn: string
}

export interface TeachingScript {
  id: string
  refId: string
  category: TeachingCategory
  title: string
  titleEn: string
  summary: string
  summaryEn: string
  /** Explicit honest note about simulator scope vs real Kubernetes. */
  simulationScopeNoteZh?: string
  simulationScopeNoteEn?: string
  steps: TeachingStep[]
  quiz?: RichQuizQuestion[]
}

export interface WrongQuestionRecord {
  id: string
  questionId: string
  courseOrModuleId: string
  topic: string
  questionType: RichQuizQuestionType
  questionZh: string
  userAnswerSummary: string
  correctAnswerSummary: string
  explanationZh: string
  recordedAt: string
  reviewed: boolean
}

export interface ReviewPlanItem {
  id: string
  title: string
  targetRoute: string
  topic: string
  dueDate: string
  completed: boolean
}

export interface LastStudySession {
  route: string
  title: string
  scriptId?: string
  stepIndex?: number
  updatedAt: string
}

export interface HighlightState {
  components: string[]
  commandText: string | null
  yamlLines: [number, number] | null
}
