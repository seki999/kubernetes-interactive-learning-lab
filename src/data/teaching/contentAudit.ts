import { COURSES } from '@/data/courses/courses'
import { FAULTS } from '@/data/faults/faults'
import { LABS } from '@/data/labs/labs'
import { SUBCOMMANDS } from '@/terminal/autocomplete/getCompletions'
import { ALL_RESOURCE_KINDS } from '@/types/k8s'
import {
  CLUSTER_COMPONENT_SCRIPTS,
  CLUSTER_COMPONENT_SPECS,
  COURSE_TEACHING_SCRIPTS,
  FAULT_TEACHING_SCRIPTS,
  LAB_TEACHING_SCRIPTS,
  TERMINAL_COMMAND_GUIDES,
  TERMINAL_COMMAND_SCRIPTS,
  TRACE_SCENARIO_GUIDES,
  TRACE_SCENARIO_SCRIPTS,
  YAML_RESOURCE_GUIDES,
  YAML_RESOURCE_SCRIPTS,
} from './index'
import type { TeachingScript } from '@/teaching/types'

export interface ContentAuditItemResult {
  id: string
  hasOriginalContent: boolean
  hasDualSpeakerDialogue: boolean
  hasTeachingSteps: boolean
  hasValidBilingualSpeech: boolean
  hasAnimationOrVisualSync: boolean
  hasPracticeOrVerification: boolean
  hasSummaryOrQuiz: boolean
  missingFields: string[]
}

export interface ContentCategoryAuditReport {
  category: string
  totalExpected: number
  totalCovered: number
  coveragePercent: number
  missingIds: string[]
  items: ContentAuditItemResult[]
}

export interface FullContentCoverageReport {
  generatedAt: string
  overallTotal: number
  overallCovered: number
  overallCoveragePercent: number
  allQuizTypesCovered: string[]
  categories: ContentCategoryAuditReport[]
}

function inspectScript(
  id: string,
  script: TeachingScript | undefined,
  hasOriginalContent: boolean,
  requirePractice = false
): ContentAuditItemResult {
  const missingFields: string[] = []
  if (!hasOriginalContent) missingFields.push('originalContent')
  if (!script) {
    return {
      id,
      hasOriginalContent,
      hasDualSpeakerDialogue: false,
      hasTeachingSteps: false,
      hasValidBilingualSpeech: false,
      hasAnimationOrVisualSync: false,
      hasPracticeOrVerification: false,
      hasSummaryOrQuiz: false,
      missingFields: [...missingFields, 'teachingScript'],
    }
  }

  const speakers = new Set(script.steps.map((s) => s.speaker))
  const hasDualSpeakerDialogue = speakers.has('alex') && speakers.has('ken')
  const hasTeachingSteps = script.steps.length >= 4
  const hasValidBilingualSpeech = script.steps.every(
    (s) => s.zh.trim().length > 5 && s.en.trim().length > 5
  )
  const hasAnimationOrVisualSync = script.steps.some(
    (s) =>
      Boolean(s.animation) ||
      s.highlightComponents.length > 0 ||
      Boolean(s.yamlLines) ||
      Boolean(s.cameraTarget)
  )
  const hasPracticeOrVerification =
    !requirePractice ||
    script.steps.some((s) => Boolean(s.practiceTask)) ||
    Boolean(script.quiz && script.quiz.length > 0)
  const hasSummaryOrQuiz =
    script.summary.trim().length > 0 ||
    script.steps.some((s) => s.phase === 'summary') ||
    Boolean(script.quiz && script.quiz.length > 0)

  if (!hasDualSpeakerDialogue) missingFields.push('dualSpeakerDialogue')
  if (!hasTeachingSteps) missingFields.push('teachingSteps')
  if (!hasValidBilingualSpeech) missingFields.push('bilingualSpeechText')
  if (!hasAnimationOrVisualSync) missingFields.push('animationOrVisualSync')
  if (!hasPracticeOrVerification) missingFields.push('practiceOrVerification')
  if (!hasSummaryOrQuiz) missingFields.push('summaryOrQuiz')

  return {
    id,
    hasOriginalContent,
    hasDualSpeakerDialogue,
    hasTeachingSteps,
    hasValidBilingualSpeech,
    hasAnimationOrVisualSync,
    hasPracticeOrVerification,
    hasSummaryOrQuiz,
    missingFields,
  }
}

export function runContentCoverageAudit(): FullContentCoverageReport {
  const categories: ContentCategoryAuditReport[] = []

  // 1. Courses (all 32)
  const courseItems = COURSES.map((course) =>
    inspectScript(
      course.id,
      COURSE_TEACHING_SCRIPTS[course.id],
      course.concept.length > 0 && course.objectives.length > 0,
      true
    )
  )
  categories.push(summarizeCategory('课程 (Courses)', courseItems))

  // 2. Terminal Commands (all 26 SUBCOMMANDS)
  const cmdItems = SUBCOMMANDS.map((cmd) => {
    const guide = TERMINAL_COMMAND_GUIDES.find((g) => g.subcommand === cmd)
    return inspectScript(cmd, TERMINAL_COMMAND_SCRIPTS[cmd], Boolean(guide), true)
  })
  categories.push(summarizeCategory('kubectl 命令 (Terminal)', cmdItems))

  // 3. YAML Resource Templates (all 17 ResourceKinds + CompleteCluster)
  const expectedYamlKinds: string[] = [...ALL_RESOURCE_KINDS, 'CompleteCluster']
  const yamlItems = expectedYamlKinds.map((kind) => {
    const guide = YAML_RESOURCE_GUIDES.find((g) => g.kind === kind)
    const script = guide ? YAML_RESOURCE_SCRIPTS[guide.id] : undefined
    return inspectScript(
      kind,
      script,
      Boolean(guide && guide.yaml.trim().length > 0 && guide.fields.length > 0),
      true
    )
  })
  categories.push(summarizeCategory('YAML 资源模板 (YAML Lab)', yamlItems))

  // 4. Trace Scenarios (14 required scenarios)
  const traceItems = TRACE_SCENARIO_GUIDES.map((scenario) =>
    inspectScript(
      scenario.id,
      TRACE_SCENARIO_SCRIPTS[scenario.id],
      scenario.flowSteps.length >= 3 && scenario.realK8sPrincipleZh.length > 0,
      true
    )
  )
  categories.push(summarizeCategory('请求追踪场景 (Traces)', traceItems))

  // 5. 3D Cluster Components (all 25 required components)
  const clusterItems = CLUSTER_COMPONENT_SPECS.map((spec) =>
    inspectScript(
      spec.id,
      CLUSTER_COMPONENT_SCRIPTS[spec.id],
      spec.nameZh.length > 0 && spec.geometryLabel.length > 0,
      true
    )
  )
  categories.push(summarizeCategory('3D 集群核心组件 (Cluster 3D)', clusterItems))

  // 6. Labs (all 28 existing labs)
  const labItems = LABS.map((lab) =>
    inspectScript(
      lab.id,
      LAB_TEACHING_SCRIPTS[lab.id],
      lab.goal.length > 0 && lab.hints.length > 0,
      true
    )
  )
  categories.push(summarizeCategory('动手实验 (Labs)', labItems))

  // 7. Fault Scenarios (all 20 existing fault scenarios)
  const faultItems = FAULTS.map((fault) =>
    inspectScript(
      fault.id,
      FAULT_TEACHING_SCRIPTS[fault.id],
      fault.description.length > 0 && fault.troubleshooting.length > 0,
      false
    )
  )
  categories.push(summarizeCategory('故障场景 (Fault Lab)', faultItems))

  const overallTotal = categories.reduce((sum, c) => sum + c.totalExpected, 0)
  const overallCovered = categories.reduce((sum, c) => sum + c.totalCovered, 0)

  const quizTypes = new Set<string>()
  Object.values(COURSE_TEACHING_SCRIPTS).forEach((script) => {
    script.quiz?.forEach((q) => quizTypes.add(q.type))
  })

  return {
    generatedAt: new Date().toISOString(),
    overallTotal,
    overallCovered,
    overallCoveragePercent:
      overallTotal === 0 ? 100 : Math.round((overallCovered / overallTotal) * 100),
    allQuizTypesCovered: [...quizTypes].sort(),
    categories,
  }
}

function summarizeCategory(
  category: string,
  items: ContentAuditItemResult[]
): ContentCategoryAuditReport {
  const missingIds = items
    .filter((i) => i.missingFields.length > 0)
    .map((i) => `${i.id}(${i.missingFields.join(',')})`)
  const totalCovered = items.length - missingIds.length
  return {
    category,
    totalExpected: items.length,
    totalCovered,
    coveragePercent:
      items.length === 0 ? 100 : Math.round((totalCovered / items.length) * 100),
    missingIds,
    items,
  }
}

export function formatCoverageReportMarkdown(report: FullContentCoverageReport): string {
  const lines: string[] = [
    '# Kubernetes Interactive Learning Lab 2.0 教学内容完整性覆盖率报告',
    '',
    `生成时间：${report.generatedAt}`,
    '',
    `## 总体覆盖率：${report.overallCovered} / ${report.overallTotal}（**${report.overallCoveragePercent}%**）`,
    '',
    `支持的知识检查题型（${report.allQuizTypesCovered.length}/8）：\`${report.allQuizTypesCovered.join('`, `')}\``,
    '',
    '| 教学模块 | 应覆盖数 | 完整覆盖数 | 覆盖率 | 缺失项 |',
    '| --- | ---: | ---: | ---: | --- |',
  ]

  for (const cat of report.categories) {
    lines.push(
      `| ${cat.category} | ${cat.totalExpected} | ${cat.totalCovered} | **${cat.coveragePercent}%** | ${cat.missingIds.length === 0 ? '无' : cat.missingIds.join('; ')} |`
    )
  }

  lines.push(
    '',
    '## 检查维度说明',
    '',
    '- 原有内容完整保留（Course / Command / YAML / Trace / Lab / Fault）。',
    '- Alex & Ken 双人真实技术对话覆盖全部模块。',
    '- 中英文双语语音文本（`zh` + `en`）非空有效。',
    '- 联动动画、高亮组件或 YAML 行号定义完整。',
    '- 包含动手实践任务、真实状态校验或知识检查与总结。'
  )

  return lines.join('\n')
}
