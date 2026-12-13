import { emitTeachingEvent } from '../teachingEventBus'
import type { HighlightState, TeachingStep } from '../types'

/**
 * HighlightEngine: synchronizes highlights across 3D models, kubectl commands, and YAML editor lines.
 */
export class HighlightEngine {
  private state: HighlightState = {
    components: [],
    commandText: null,
    yamlLines: null,
  }

  getState(): HighlightState {
    return this.state
  }

  applyStep(step: TeachingStep | null): HighlightState {
    const next: HighlightState = {
      components: step?.highlightComponents ? [...step.highlightComponents] : [],
      commandText: step?.command ?? null,
      yamlLines: step?.yamlLines ? [step.yamlLines[0], step.yamlLines[1]] : null,
    }
    this.state = next
    emitTeachingEvent({ type: 'HIGHLIGHT_CHANGED', payload: next })
    return next
  }

  setHighlights(partial: Partial<HighlightState>): HighlightState {
    this.state = {
      ...this.state,
      ...partial,
    }
    emitTeachingEvent({ type: 'HIGHLIGHT_CHANGED', payload: this.state })
    return this.state
  }

  clear(): HighlightState {
    return this.applyStep(null)
  }
}

export const highlightEngine = new HighlightEngine()
