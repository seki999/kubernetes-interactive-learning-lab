import { emitTeachingEvent } from '../teachingEventBus'
import { SPEAKERS, type SpeakerId, type TeachingLanguage } from '../types'

export interface SpeechVoiceOption {
  voiceURI: string
  name: string
  lang: string
}

export interface SpeechSpeakOptions {
  stepId: string
  speaker: SpeakerId
  zhText: string
  enText: string
  language: TeachingLanguage
  rate: number
  voiceURI?: string
  onEnd?: (completedNaturally: boolean) => void
  onFallback?: (reason: string) => void
}

/**
 * SpeechEngine: Web Speech API (SpeechSynthesis) controller.
 * - Requires explicit user gesture before first playback.
 * - Supports play / pause / resume / stop / rate / language / per-speaker voice.
 * - Drives step progression via real utterance `onend` events.
 * - Automatically cancels utterances on stop or page navigation.
 * - Gracefully degrades to text-mode teaching if SpeechSynthesis is unavailable.
 */
export class SpeechEngine {
  private unlockedByUserGesture = false
  private currentStepId: string | null = null
  private paused = false
  private speaking = false
  private activeSessionId = 0
  private voices: SpeechSynthesisVoice[] = []
  private voiceListeners = new Set<() => void>()

  constructor() {
    this.refreshVoices()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const synth = window.speechSynthesis
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', () => {
          this.refreshVoices()
          this.voiceListeners.forEach((cb) => cb())
        })
      }
    }
  }

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.speechSynthesis !== 'undefined' &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    )
  }

  isUnlocked(): boolean {
    return this.unlockedByUserGesture
  }

  markUserGestureUnlocked(): void {
    this.unlockedByUserGesture = true
  }

  isSpeaking(): boolean {
    return this.speaking
  }

  isPaused(): boolean {
    return this.paused
  }

  refreshVoices(): SpeechVoiceOption[] {
    if (!this.isSupported()) {
      this.voices = []
      return []
    }
    try {
      this.voices = window.speechSynthesis.getVoices() ?? []
    } catch {
      this.voices = []
    }
    return this.getAvailableVoices()
  }

  getAvailableVoices(): SpeechVoiceOption[] {
    return this.voices.map((voice) => ({
      voiceURI: voice.voiceURI,
      name: voice.name,
      lang: voice.lang,
    }))
  }

  onVoicesChanged(listener: () => void): () => void {
    this.voiceListeners.add(listener)
    return () => {
      this.voiceListeners.delete(listener)
    }
  }

  pickDefaultVoiceURI(speaker: SpeakerId, langPrefix: 'zh' | 'en'): string | undefined {
    if (this.voices.length === 0) this.refreshVoices()
    const matching = this.voices.filter((voice) =>
      voice.lang.toLowerCase().startsWith(langPrefix)
    )
    if (matching.length === 0) return this.voices[0]?.voiceURI
    if (speaker === 'alex') {
      return matching[0]?.voiceURI
    }
    return matching[1]?.voiceURI ?? matching[0]?.voiceURI
  }

  speak(options: SpeechSpeakOptions): boolean {
    this.stop()

    if (!this.unlockedByUserGesture) {
      options.onFallback?.('请先点击“播放”按钮以启动浏览器语音朗读。')
      return false
    }

    if (!this.isSupported()) {
      const reason = '当前浏览器不支持 Web Speech API，已自动切换为文字同步教学模式。'
      emitTeachingEvent({ type: 'SPEECH_FALLBACK', payload: { reason } })
      options.onFallback?.(reason)
      return false
    }

    const segments: Array<{ text: string; lang: string }> =
      options.language === 'bilingual'
        ? [
            { text: options.zhText, lang: 'zh-CN' },
            { text: options.enText, lang: 'en-US' },
          ]
        : options.language === 'en'
          ? [{ text: options.enText, lang: 'en-US' }]
          : [{ text: options.zhText, lang: 'zh-CN' }]

    const nonEmptySegments = segments.filter((segment) => segment.text.trim().length > 0)
    if (nonEmptySegments.length === 0) {
      options.onEnd?.(true)
      return true
    }

    this.activeSessionId += 1
    const sessionId = this.activeSessionId
    this.currentStepId = options.stepId
    this.speaking = true
    this.paused = false

    const speakerProfile = SPEAKERS[options.speaker]
    const synth = window.speechSynthesis

    const speakSegmentAt = (index: number) => {
      if (sessionId !== this.activeSessionId) return
      const segment = nonEmptySegments[index]
      if (!segment) {
        this.speaking = false
        this.paused = false
        emitTeachingEvent({
          type: 'SPEECH_ENDED',
          payload: { stepId: options.stepId, completedNaturally: true },
        })
        options.onEnd?.(true)
        return
      }

      const utterance = new SpeechSynthesisUtterance(segment.text)
      utterance.lang = segment.lang
      utterance.rate = Math.min(
        2,
        Math.max(0.5, options.rate + speakerProfile.defaultRateOffset)
      )
      utterance.pitch = speakerProfile.defaultPitch

      const langPrefix = segment.lang.startsWith('en') ? 'en' : 'zh'
      const targetVoiceURI =
        options.voiceURI || this.pickDefaultVoiceURI(options.speaker, langPrefix)
      if (targetVoiceURI) {
        const found = this.voices.find((voice) => voice.voiceURI === targetVoiceURI)
        if (found) utterance.voice = found
      }

      utterance.onstart = () => {
        if (sessionId !== this.activeSessionId) return
        emitTeachingEvent({
          type: 'SPEECH_STARTED',
          payload: {
            stepId: options.stepId,
            speaker: options.speaker,
            text: segment.text,
            lang: segment.lang,
          },
        })
      }

      utterance.onend = () => {
        if (sessionId !== this.activeSessionId) return
        speakSegmentAt(index + 1)
      }

      utterance.onerror = (event) => {
        if (sessionId !== this.activeSessionId) return
        if (event.error === 'canceled' || event.error === 'interrupted') {
          this.speaking = false
          return
        }
        this.speaking = false
        const reason = `语音朗读不可用（${event.error}），已切换为文字教学模式。`
        emitTeachingEvent({ type: 'SPEECH_FALLBACK', payload: { reason } })
        options.onFallback?.(reason)
      }

      try {
        synth.speak(utterance)
      } catch {
        this.speaking = false
        const reason = '语音引擎调用失败，已自动降级为文字教学模式。'
        emitTeachingEvent({ type: 'SPEECH_FALLBACK', payload: { reason } })
        options.onFallback?.(reason)
      }
    }

    speakSegmentAt(0)
    return true
  }

  pause(): void {
    if (!this.isSupported() || !this.speaking) return
    try {
      window.speechSynthesis.pause()
      this.paused = true
      if (this.currentStepId) {
        emitTeachingEvent({
          type: 'SPEECH_PAUSED',
          payload: { stepId: this.currentStepId },
        })
      }
    } catch {
      // Ignore browser quirks
    }
  }

  resume(): void {
    if (!this.isSupported() || !this.paused) return
    try {
      window.speechSynthesis.resume()
      this.paused = false
      if (this.currentStepId) {
        emitTeachingEvent({
          type: 'SPEECH_RESUMED',
          payload: { stepId: this.currentStepId },
        })
      }
    } catch {
      // Ignore browser quirks
    }
  }

  stop(): void {
    this.activeSessionId += 1
    const prevStepId = this.currentStepId
    this.speaking = false
    this.paused = false
    this.currentStepId = null
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore cancel errors in test environments
      }
    }
    if (prevStepId) {
      emitTeachingEvent({
        type: 'SPEECH_ENDED',
        payload: { stepId: prevStepId, completedNaturally: false },
      })
    }
  }
}

export const speechEngine = new SpeechEngine()
