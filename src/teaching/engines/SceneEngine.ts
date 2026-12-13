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

  triggerAnimation(animation: TeachingAnimationSpec): void {
    this.activeAnimation = animation
    emitTeachingEvent({
      type: 'ANIMATION_TRIGGERED',
      payload: animation,
    })
  }
}

export const sceneEngine = new SceneEngine()
