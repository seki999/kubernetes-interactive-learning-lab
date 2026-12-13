import { useEtcdStore } from '@/kubernetes/api-server/store'
import { emitTeachingEvent } from '../teachingEventBus'
import type {
  PracticeVerificationContext,
  PracticeVerificationResult,
  TeachingPracticeTask,
} from '../types'

function normalizeCommand(command: string): string {
  return command
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\bpo\b/g, 'pods')
    .replace(/\bpod\b/g, 'pods')
    .replace(/\bdeploy\b/g, 'deployments')
    .replace(/\bdeployment\b/g, 'deployments')
    .replace(/\bsvc\b/g, 'services')
    .replace(/\bservice\b/g, 'services')
    .replace(/\bno\b/g, 'nodes')
    .replace(/\bnode\b/g, 'nodes')
    .replace(/\bns\b/g, 'namespaces')
    .replace(/\bnamespace\b/g, 'namespaces')
    .replace(/\bcm\b/g, 'configmaps')
    .replace(/\bconfigmap\b/g, 'configmaps')
    .replace(/\brs\b/g, 'replicasets')
    .replace(/\breplicaset\b/g, 'replicasets')
    .replace(/\bsts\b/g, 'statefulsets')
    .replace(/\bstatefulset\b/g, 'statefulsets')
    .replace(/\bds\b/g, 'daemonsets')
    .replace(/\bdaemonset\b/g, 'daemonsets')
    .replace(/\bing\b/g, 'ingresses')
    .replace(/\bingress\b/g, 'ingresses')
    .replace(/\bcj\b/g, 'cronjobs')
    .replace(/\bcronjob\b/g, 'cronjobs')
    .replace(/\bjob\b/g, 'jobs')
    .replace(/\bep\b/g, 'endpoints')
    .replace(/(^|\s)-A(\s|$)/g, '$1--all-namespaces$2')
    .toLowerCase()
}

export function isEquivalentKubectlCommand(
  input: string,
  acceptedPatterns: string[]
): boolean {
  const normalizedInput = normalizeCommand(input)
  if (!normalizedInput) return false

  return acceptedPatterns.some((pattern) => {
    const normalizedPattern = normalizeCommand(pattern)
    if (normalizedInput === normalizedPattern) return true
    try {
      const regex = new RegExp(pattern, 'i')
      if (regex.test(input.trim()) || regex.test(normalizedInput)) return true
    } catch {
      // Not a regex; compare normalized tokens
    }
    return false
  })
}

/**
 * PracticeEngine: evaluates user hands-on operations by prioritizing actual cluster state
 * and real simulator command outputs, while accepting equivalent valid kubectl commands.
 */
export class PracticeEngine {
  verify(
    task: TeachingPracticeTask,
    partialContext: Partial<PracticeVerificationContext> = {}
  ): PracticeVerificationResult {
    const resources =
      partialContext.resources ?? Object.values(useEtcdStore.getState().resources)
    const context: PracticeVerificationContext = {
      resources,
      command: partialContext.command,
      commandOutputLines: partialContext.commandOutputLines,
      commandIsError: partialContext.commandIsError,
      yamlContent: partialContext.yamlContent,
    }

    let result: PracticeVerificationResult

    // 1. Prioritize actual virtual cluster state verification when provided.
    if (task.verifyState) {
      result = task.verifyState(context)
    } else if (task.expectedOutputIncludes && context.commandOutputLines) {
      const outputText = context.commandOutputLines.join('\n').toLowerCase()
      const allMatched =
        !context.commandIsError &&
        task.expectedOutputIncludes.every((needle) =>
          outputText.includes(needle.toLowerCase())
        )
      result = allMatched
        ? {
            passed: true,
            messageZh: '验证通过！真实模拟输出已达到任务预期。',
            messageEn: 'Verified! Real simulator output matched the task expectations.',
          }
        : {
            passed: false,
            messageZh: '命令输出未包含预期关键信息，请检查参数和当前命名空间后重试。',
            messageEn:
              'Output did not match expected details. Check flags and namespace and try again.',
          }
    } else if (task.acceptedCommandPatterns && context.command) {
      const matched =
        !context.commandIsError &&
        isEquivalentKubectlCommand(context.command, task.acceptedCommandPatterns)
      result = matched
        ? {
            passed: true,
            messageZh: '验证通过！等价 kubectl 命令已正确执行。',
            messageEn: 'Verified! Equivalent kubectl command executed successfully.',
          }
        : {
            passed: false,
            messageZh: `尚未满足任务要求。提示：${task.hintZh ?? task.suggestedCommand ?? '请核对命令语法'}`,
            messageEn: `Not quite yet. Hint: ${task.hintEn ?? task.suggestedCommand ?? 'Check command syntax'}`,
          }
    } else {
      result = {
        passed: false,
        messageZh: '请先执行命令或应用配置，再进行验证。',
        messageEn: 'Please run a command or apply configuration before verifying.',
      }
    }

    emitTeachingEvent({
      type: 'PRACTICE_VERIFIED',
      payload: {
        taskId: task.id,
        passed: result.passed,
        message: result.messageZh,
      },
    })

    return result
  }
}

export const practiceEngine = new PracticeEngine()
