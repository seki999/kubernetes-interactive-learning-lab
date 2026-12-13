import {
  emitTeachingEvent,
  ensureDomainTeachingBridge,
  subscribeTeachingEvents,
} from '../teachingEventBus'
import { dialogueEngine } from './DialogueEngine'
import { highlightEngine } from './HighlightEngine'
import { progressEngine } from './ProgressEngine'
import { sceneEngine } from './SceneEngine'
import { speechEngine } from './SpeechEngine'
import type { TeachingLanguage, TeachingScript, TeachingStep } from '../types'

export interface TimelinePlaybackConfig {
  language: TeachingLanguage
  rate: number
  autoPlay: boolean
  alexVoiceURI?: string
  kenVoiceURI?: string
  onStateSync?: () => void
  onFallback?: (reason: string) => void
  onScriptComplete?: (scriptId: string) => void
}

/**
 * TimelineEngine: orchestrates step transitions across DialogueEngine, SpeechEngine,
 * HighlightEngine, SceneEngine, and ProgressEngine.
 *
 * Step progression is strictly event-driven:
 * 1. When SpeechSynthesis fires `onend` and autoPlay is enabled (and no blocking event is awaited),
 *    it advances to the next step.
 * 2. When a step specifies `waitForEvent` (a real Kubernetes simulation DomainEvent), receiving
 *    that real event through the unified Teaching Event Bus unlocks/advances the step.
 */
export class TimelineEngine {
  private isPlaying = false
  private fallbackReason: string | null = null
  private config: TimelinePlaybackConfig = {
    language: 'zh',
    rate: 1,
    autoPlay: true,
  }
  private bridgeUnsub: (() => void) | null = null

  constructor() {
    ensureDomainTeachingBridge()
    this.bridgeUnsub = subscribeTeachingEvents((event) => {
      if (event.type !== 'DOMAIN_EVENT_BRIDGED') return
      const currentStep = dialogueEngine.getCurrentStep()
      if (!currentStep?.waitForEvent) return
      if (event.payload.domainEvent.type === currentStep.waitForEvent) {
        this.nextStep(this.isPlaying)
      }
    })
  }

  configure(partial: Partial<TimelinePlaybackConfig>): void {
    this.config = { ...this.config, ...partial }
  }

  getIsPlaying(): boolean {
    return this.isPlaying
  }

  getFallbackReason(): string | null {
    return this.fallbackReason
  }

  loadScript(script: TeachingScript, startIndex?: number): TeachingStep | null {
    speechEngine.stop()
    this.isPlaying = false
    this.fallbackReason = null
    // Clear any stale animation from a previously viewed command/course before applying new script
    sceneEngine.clearAnimation()

    const resumeIndex =
      startIndex !== undefined ? startIndex : progressEngine.getBookmark(script.id)
    const step = dialogueEngine.loadScript(script, resumeIndex)

    emitTeachingEvent({
      type: 'SCRIPT_LOADED',
      payload: { scriptId: script.id, totalSteps: script.steps.length },
    })

    this.applyCurrentStep(false)
    this.config.onStateSync?.()
    return step
  }

  goToStep(index: number, speakAfter = false): TeachingStep | null {
    const script = dialogueEngine.getScript()
    if (!script) return null
    speechEngine.stop()
    const step = dialogueEngine.setStepIndex(index)
    if (!step) return null

    progressEngine.saveBookmark(script.id, dialogueEngine.getStepIndex())
    this.applyCurrentStep(speakAfter)
    this.config.onStateSync?.()
    return step
  }

  playCurrentStep(fromUserGesture = false): void {
    if (fromUserGesture) {
      speechEngine.markUserGestureUnlocked()
    }
    const step = dialogueEngine.getCurrentStep()
    if (!step) return

    this.isPlaying = true
    this.fallbackReason = null
    this.applyStepEffects(step)

    const voiceURI =
      step.speaker === 'alex' ? this.config.alexVoiceURI : this.config.kenVoiceURI

    const started = speechEngine.speak({
      stepId: step.id,
      speaker: step.speaker,
      zhText: step.zh,
      enText: step.en,
      language: this.config.language,
      rate: this.config.rate,
      voiceURI,
      onEnd: (completedNaturally) => {
        if (!completedNaturally || !this.isPlaying) return
        if (step.waitForEvent) {
          // Wait for the real Kubernetes simulation domain event to fire.
          this.config.onStateSync?.()
          return
        }
        if (this.config.autoPlay) {
          this.advanceAfterStepEnd()
        } else {
          this.isPlaying = false
          this.config.onStateSync?.()
        }
      },
      onFallback: (reason) => {
        this.fallbackReason = reason
        this.isPlaying = false
        this.config.onFallback?.(reason)
        this.config.onStateSync?.()
      },
    })

    if (!started) {
      this.isPlaying = false
    }
    this.config.onStateSync?.()
  }

  pause(): void {
    speechEngine.pause()
    this.isPlaying = false
    this.config.onStateSync?.()
  }

  resume(): void {
    if (speechEngine.isPaused()) {
      speechEngine.resume()
      this.isPlaying = true
      this.config.onStateSync?.()
      return
    }
    this.playCurrentStep(true)
  }

  stop(): void {
    this.isPlaying = false
    speechEngine.stop()
    this.config.onStateSync?.()
  }

  nextStep(autoSpeak = this.isPlaying): TeachingStep | null {
    const script = dialogueEngine.getScript()
    if (!script) return null
    const current = dialogueEngine.getCurrentStep()
    const currentIndex = dialogueEngine.getStepIndex()

    let nextIndex = currentIndex + 1
    if (current?.nextStepId) {
      const explicitIdx = script.steps.findIndex((s) => s.id === current.nextStepId)
      if (explicitIdx >= 0) nextIndex = explicitIdx
    }

    if (nextIndex >= script.steps.length) {
      this.isPlaying = false
      speechEngine.stop()
      progressEngine.markScriptDone(script.id)
      this.config.onScriptComplete?.(script.id)
      this.config.onStateSync?.()
      return null
    }
    return this.goToStep(nextIndex, autoSpeak)
  }

  prevStep(autoSpeak = this.isPlaying): TeachingStep | null {
    const currentIndex = dialogueEngine.getStepIndex()
    return this.goToStep(Math.max(0, currentIndex - 1), autoSpeak)
  }

  nextTopic(autoSpeak = this.isPlaying): TeachingStep | null {
    return this.goToStep(dialogueEngine.getNextTopicIndex(), autoSpeak)
  }

  prevTopic(autoSpeak = this.isPlaying): TeachingStep | null {
    return this.goToStep(dialogueEngine.getPrevTopicIndex(), autoSpeak)
  }

  dispose(): void {
    this.stop()
    this.bridgeUnsub?.()
    this.bridgeUnsub = null
  }

  private advanceAfterStepEnd(): void {
    const script = dialogueEngine.getScript()
    if (!script) return
    const next = this.nextStep(true)
    if (!next) {
      this.isPlaying = false
      this.config.onStateSync?.()
    }
  }

  private applyCurrentStep(speakAfter: boolean): void {
    const step = dialogueEngine.getCurrentStep()
    if (!step) {
      highlightEngine.clear()
      sceneEngine.applyStep(null)
      return
    }
    this.applyStepEffects(step)
    if (speakAfter) {
      this.playCurrentStep(false)
    }
  }

  private applyStepEffects(step: TeachingStep): void {
    const script = dialogueEngine.getScript()
    if (script) {
      emitTeachingEvent({
        type: 'STEP_CHANGED',
        payload: {
          scriptId: script.id,
          stepIndex: dialogueEngine.getStepIndex(),
          step,
        },
      })
    }
    highlightEngine.applyStep(step)
    if (step.animation) {
      sceneEngine.applyStep(step)
    } else if (step.highlightComponents.length > 0) {
      sceneEngine.applyStep({
        ...step,
        animation: {
          type: 'api-sync',
          targetComponents: step.highlightComponents,
          labelZh: step.topic,
        },
      })
    } else {
      sceneEngine.applyStep(step)
    }
  }
}

export const timelineEngine = new TimelineEngine()
