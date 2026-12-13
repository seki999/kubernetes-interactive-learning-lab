import {
  SPEAKERS,
  type SpeakerProfile,
  type TeachingLanguage,
  type TeachingScript,
  type TeachingStep,
} from '../types'

export interface PodcastFourLineRound {
  speaker1: string
  speaker2: string
  speaker3: string
  speaker4: string
}

function sanitizeDialogueLine(text: string): string {
  return text
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Converts any TeachingScript into strict 4-line podcast groups:
 *   Speaker 1: <Chinese Host Question>
 *   Speaker 2: <Chinese Expert Answer>
 *   Speaker 3: <Natural English Host Question (CEFR B2/C1)>
 *   Speaker 4: <Natural English Expert Answer (CEFR B2/C1)>
 *
 * Output contains NO markdown headers, numbering, brackets, stage directions,
 * or code fences so external subtitle & TTS parsers can consume it directly.
 */
export function buildFourLinePodcastRounds(
  script: TeachingScript
): PodcastFourLineRound[] {
  const rounds: PodcastFourLineRound[] = []
  const steps = script.steps

  let i = 0
  while (i < steps.length) {
    const first = steps[i]
    const second = steps[i + 1]

    if (first && second && first.speaker === 'ken' && second.speaker === 'alex') {
      rounds.push({
        speaker1: sanitizeDialogueLine(first.zh),
        speaker2: sanitizeDialogueLine(second.zh),
        speaker3: sanitizeDialogueLine(first.en),
        speaker4: sanitizeDialogueLine(second.en),
      })
      i += 2
    } else if (first && second && first.speaker === 'alex' && second.speaker === 'ken') {
      rounds.push({
        speaker1: sanitizeDialogueLine(second.zh),
        speaker2: sanitizeDialogueLine(first.zh),
        speaker3: sanitizeDialogueLine(second.en),
        speaker4: sanitizeDialogueLine(first.en),
      })
      i += 2
    } else if (first && second) {
      const host = first.speaker === 'ken' ? first : second
      const expert = first.speaker === 'ken' ? second : first
      rounds.push({
        speaker1: sanitizeDialogueLine(host.zh),
        speaker2: sanitizeDialogueLine(expert.zh),
        speaker3: sanitizeDialogueLine(host.en),
        speaker4: sanitizeDialogueLine(expert.en),
      })
      i += 2
    } else if (first) {
      rounds.push({
        speaker1:
          first.speaker === 'ken'
            ? sanitizeDialogueLine(first.zh)
            : `那关于「${first.topic}」，最后还有什么必须记住的重点？`,
        speaker2:
          first.speaker === 'alex'
            ? sanitizeDialogueLine(first.zh)
            : sanitizeDialogueLine(script.summary),
        speaker3:
          first.speaker === 'ken'
            ? sanitizeDialogueLine(first.en)
            : `So what is the one big takeaway we should remember about ${first.topicEn ?? first.topic}?`,
        speaker4:
          first.speaker === 'alex'
            ? sanitizeDialogueLine(first.en)
            : sanitizeDialogueLine(script.summaryEn),
      })
      i += 1
    }
  }

  return rounds
}

export function formatFourLinePodcastScript(script: TeachingScript): string {
  return buildFourLinePodcastRounds(script)
    .map(
      (round) =>
        `Speaker 1: ${round.speaker1}\nSpeaker 2: ${round.speaker2}\nSpeaker 3: ${round.speaker3}\nSpeaker 4: ${round.speaker4}`
    )
    .join('\n\n')
}

/**
 * DialogueEngine: manages dual-speaker (Ken & Alex / Speaker 1-4) podcast scripts,
 * subtitle formatting, speaker metadata, 4-line TTS export, and topic indexing.
 */
export class DialogueEngine {
  private script: TeachingScript | null = null
  private stepIndex = 0

  loadScript(script: TeachingScript, startIndex = 0): TeachingStep | null {
    this.script = script
    this.stepIndex = Math.max(
      0,
      Math.min(startIndex, Math.max(0, script.steps.length - 1))
    )
    return this.getCurrentStep()
  }

  getScript(): TeachingScript | null {
    return this.script
  }

  getStepIndex(): number {
    return this.stepIndex
  }

  setStepIndex(index: number): TeachingStep | null {
    if (!this.script || this.script.steps.length === 0) return null
    this.stepIndex = Math.max(0, Math.min(index, this.script.steps.length - 1))
    return this.getCurrentStep()
  }

  getCurrentStep(): TeachingStep | null {
    if (!this.script) return null
    return this.script.steps[this.stepIndex] ?? null
  }

  getSpeakerProfile(step?: TeachingStep | null): SpeakerProfile {
    const active = step ?? this.getCurrentStep()
    return SPEAKERS[active?.speaker ?? 'ken']
  }

  getSpeakerLabel(step: TeachingStep, lang: 'zh' | 'en'): string {
    if (lang === 'zh') {
      return step.speaker === 'ken' ? 'Speaker 1 · Ken' : 'Speaker 2 · Alex'
    }
    return step.speaker === 'ken' ? 'Speaker 3 · Ken' : 'Speaker 4 · Alex'
  }

  getSpokenText(step: TeachingStep, language: TeachingLanguage): string {
    if (language === 'en') return step.en
    if (language === 'bilingual') return `${step.zh} ${step.en}`
    return step.zh
  }

  exportFourLinePodcast(): string {
    if (!this.script) return ''
    return formatFourLinePodcastScript(this.script)
  }

  getTopics(): Array<{ topic: string; startIndex: number }> {
    if (!this.script) return []
    const topics: Array<{ topic: string; startIndex: number }> = []
    this.script.steps.forEach((step, index) => {
      if (topics.length === 0 || topics[topics.length - 1].topic !== step.topic) {
        topics.push({ topic: step.topic, startIndex: index })
      }
    })
    return topics
  }

  getNextTopicIndex(): number {
    const topics = this.getTopics()
    const next = topics.find((item) => item.startIndex > this.stepIndex)
    return next ? next.startIndex : this.stepIndex
  }

  getPrevTopicIndex(): number {
    const topics = this.getTopics()
    let prevIndex = 0
    for (const item of topics) {
      if (item.startIndex < this.stepIndex) {
        prevIndex = item.startIndex
      }
    }
    return prevIndex
  }
}

export const dialogueEngine = new DialogueEngine()
