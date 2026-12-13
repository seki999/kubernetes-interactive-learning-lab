import {
  SPEAKERS,
  type SpeakerProfile,
  type TeachingLanguage,
  type TeachingScript,
  type TeachingStep,
} from '../types'

/**
 * DialogueEngine: manages dual-speaker (Alex & Ken) dialogue scripts,
 * subtitle formatting, speaker metadata, and topic indexing.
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
    return SPEAKERS[active?.speaker ?? 'alex']
  }

  getSpokenText(step: TeachingStep, language: TeachingLanguage): string {
    if (language === 'en') return step.en
    if (language === 'bilingual') return `${step.zh} ${step.en}`
    return step.zh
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
