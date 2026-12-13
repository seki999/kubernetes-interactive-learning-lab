import {
  subscribeDomainEventTap,
  type DomainEvent,
} from '@/simulation/event-bus/eventBus'
import type {
  CameraTarget,
  HighlightState,
  SpeakerId,
  TeachingAnimationSpec,
  TeachingStep,
} from './types'

export type TeachingEvent =
  | { type: 'SCRIPT_LOADED'; payload: { scriptId: string; totalSteps: number } }
  | {
      type: 'STEP_CHANGED'
      payload: { scriptId: string; stepIndex: number; step: TeachingStep }
    }
  | {
      type: 'SPEECH_STARTED'
      payload: { stepId: string; speaker: SpeakerId; text: string; lang: string }
    }
  | { type: 'SPEECH_PAUSED'; payload: { stepId: string } }
  | { type: 'SPEECH_RESUMED'; payload: { stepId: string } }
  | { type: 'SPEECH_ENDED'; payload: { stepId: string; completedNaturally: boolean } }
  | { type: 'SPEECH_FALLBACK'; payload: { reason: string } }
  | { type: 'HIGHLIGHT_CHANGED'; payload: HighlightState }
  | {
      type: 'CAMERA_TARGET_CHANGED'
      payload: { target: CameraTarget | null; reason: string }
    }
  | { type: 'ANIMATION_TRIGGERED'; payload: TeachingAnimationSpec }
  | {
      type: 'PRACTICE_VERIFIED'
      payload: { taskId: string; passed: boolean; message: string }
    }
  | {
      type: 'QUIZ_EVALUATED'
      payload: { moduleId: string; correct: number; total: number; wrongCount: number }
    }
  | { type: 'DOMAIN_EVENT_BRIDGED'; payload: { domainEvent: DomainEvent } }

type TeachingEventListener = (event: TeachingEvent) => void

const listeners = new Set<TeachingEventListener>()
let domainBridgeUnsubscribe: (() => void) | null = null

export function emitTeachingEvent(event: TeachingEvent): void {
  listeners.forEach((listener) => {
    try {
      listener(event)
    } catch {
      // Prevent one faulty subscriber from breaking the teaching pipeline.
    }
  })
}

export function subscribeTeachingEvents(listener: TeachingEventListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Connects the existing Kubernetes simulation domain event bus to the unified Teaching Event Bus.
 * Calling this multiple times is idempotent.
 */
export function ensureDomainTeachingBridge(): void {
  if (domainBridgeUnsubscribe) return
  domainBridgeUnsubscribe = subscribeDomainEventTap((domainEvent) => {
    emitTeachingEvent({
      type: 'DOMAIN_EVENT_BRIDGED',
      payload: { domainEvent },
    })
  })
}

export function resetTeachingEventBusForTests(): void {
  listeners.clear()
}
