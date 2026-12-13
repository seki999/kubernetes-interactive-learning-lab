import { emitTeachingEvent } from '../teachingEventBus'
import type { CameraTarget, TeachingAnimationSpec, TeachingStep } from '../types'

/**
 * SceneEngine: coordinates 3D camera targets and component animations driven by
 * teaching steps and real Kubernetes simulation domain events.
 */
export class SceneEngine {
  private cameraTarget: CameraTarget | null = null
  private activeAnimation: TeachingAnimationSpec | null = null

  getCameraTarget(): CameraTarget | null {
    return this.cameraTarget
  }

  getActiveAnimation(): TeachingAnimationSpec | null {
    return this.activeAnimation
  }

  applyStep(step: TeachingStep | null): void {
    if (!step) {
      this.cameraTarget = null
      this.activeAnimation = null
      emitTeachingEvent({
        type: 'CAMERA_TARGET_CHANGED',
        payload: { target: null, reason: 'step-cleared' },
      })
      return
    }

    if (step.cameraTarget) {
      this.cameraTarget = step.cameraTarget
      emitTeachingEvent({
        type: 'CAMERA_TARGET_CHANGED',
        payload: { target: step.cameraTarget, reason: `step:${step.id}` },
      })
    }

    if (step.animation) {
      this.triggerAnimation(step.animation)
    }
  }

  focusCamera(target: CameraTarget, reason = 'manual-focus'): void {
    this.cameraTarget = target
    emitTeachingEvent({
      type: 'CAMERA_TARGET_CHANGED',
      payload: { target, reason },
    })
  }

  clearAnimation(): void {
    this.activeAnimation = null
  }

  triggerAnimation(animation: TeachingAnimationSpec): void {
    // Clone object reference so re-triggering the same animation reliably notifies React subscribers
    const cloned: TeachingAnimationSpec = {
      ...animation,
      targetComponents: animation.targetComponents
        ? [...animation.targetComponents]
        : undefined,
    }
    this.activeAnimation = cloned
    emitTeachingEvent({
      type: 'ANIMATION_TRIGGERED',
      payload: cloned,
    })
  }
}

export const sceneEngine = new SceneEngine()
