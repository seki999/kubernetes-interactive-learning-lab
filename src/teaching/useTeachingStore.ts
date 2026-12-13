import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { dialogueEngine } from './engines/DialogueEngine'
import { highlightEngine } from './engines/HighlightEngine'
import { sceneEngine } from './engines/SceneEngine'
import { speechEngine, type SpeechVoiceOption } from './engines/SpeechEngine'
import { timelineEngine } from './engines/TimelineEngine'
import { ensureDomainTeachingBridge, subscribeTeachingEvents } from './teachingEventBus'
import type {
  CameraTarget,
  HighlightState,
  SubtitleMode,
  TeachingAnimationSpec,
  TeachingLanguage,
  TeachingScript,
  TeachingStep,
} from './types'

interface TeachingStoreState {
  script: TeachingScript | null
  stepIndex: number
  currentStep: TeachingStep | null
  isPlaying: boolean
  isPaused: boolean
  autoPlay: boolean
  rate: number
  language: TeachingLanguage
  subtitleMode: SubtitleMode
  alexVoiceURI: string
  kenVoiceURI: string
  availableVoices: SpeechVoiceOption[]
  speechSupported: boolean
  fallbackMessage: string | null
  highlights: HighlightState
  cameraTarget: CameraTarget | null
  activeAnimation: TeachingAnimationSpec | null

  loadScript: (script: TeachingScript, startIndex?: number) => void
  play: () => void
  pause: () => void
  resume: () => void
  stop: () => void
  goToStep: (index: number, autoSpeak?: boolean) => void
  nextStep: () => void
  prevStep: () => void
  nextTopic: () => void
  prevTopic: () => void
  setAutoPlay: (autoPlay: boolean) => void
  setRate: (rate: number) => void
  setLanguage: (language: TeachingLanguage) => void
  setSubtitleMode: (mode: SubtitleMode) => void
  setAlexVoiceURI: (uri: string) => void
  setKenVoiceURI: (uri: string) => void
  refreshVoices: () => void
  clearHighlights: () => void
}

ensureDomainTeachingBridge()

export const useTeachingStore = create<TeachingStoreState>()(
  persist(
    (set, get) => {
      const syncFromEngines = () => {
        set({
          script: dialogueEngine.getScript(),
          stepIndex: dialogueEngine.getStepIndex(),
          currentStep: dialogueEngine.getCurrentStep(),
          isPlaying: timelineEngine.getIsPlaying(),
          isPaused: speechEngine.isPaused(),
          fallbackMessage: timelineEngine.getFallbackReason(),
          highlights: highlightEngine.getState(),
          cameraTarget: sceneEngine.getCameraTarget(),
          activeAnimation: sceneEngine.getActiveAnimation(),
        })
      }

      const pushConfig = () => {
        const s = get()
        timelineEngine.configure({
          language: s.language,
          rate: s.rate,
          autoPlay: s.autoPlay,
          alexVoiceURI: s.alexVoiceURI || undefined,
          kenVoiceURI: s.kenVoiceURI || undefined,
          onStateSync: syncFromEngines,
          onFallback: (reason) => set({ fallbackMessage: reason }),
        })
      }

      subscribeTeachingEvents((event) => {
        if (event.type === 'HIGHLIGHT_CHANGED') {
          set({ highlights: event.payload })
        } else if (event.type === 'CAMERA_TARGET_CHANGED') {
          set({ cameraTarget: event.payload.target })
        } else if (event.type === 'ANIMATION_TRIGGERED') {
          set({ activeAnimation: event.payload })
        }
      })

      speechEngine.onVoicesChanged(() => {
        set({ availableVoices: speechEngine.getAvailableVoices() })
      })

      return {
        script: null,
        stepIndex: 0,
        currentStep: null,
        isPlaying: false,
        isPaused: false,
        autoPlay: true,
        rate: 1,
        language: 'zh',
        subtitleMode: 'bilingual',
        alexVoiceURI: '',
        kenVoiceURI: '',
        availableVoices: speechEngine.getAvailableVoices(),
        speechSupported: speechEngine.isSupported(),
        fallbackMessage: null,
        highlights: highlightEngine.getState(),
        cameraTarget: null,
        activeAnimation: null,

        loadScript: (script, startIndex) => {
          pushConfig()
          timelineEngine.loadScript(script, startIndex)
          syncFromEngines()
        },

        play: () => {
          pushConfig()
          timelineEngine.playCurrentStep(true)
          syncFromEngines()
        },

        pause: () => {
          timelineEngine.pause()
          syncFromEngines()
        },

        resume: () => {
          pushConfig()
          timelineEngine.resume()
          syncFromEngines()
        },

        stop: () => {
          timelineEngine.stop()
          syncFromEngines()
        },

        goToStep: (index, autoSpeak = false) => {
          pushConfig()
          timelineEngine.goToStep(index, autoSpeak)
          syncFromEngines()
        },

        nextStep: () => {
          pushConfig()
          timelineEngine.nextStep(get().isPlaying)
          syncFromEngines()
        },

        prevStep: () => {
          pushConfig()
          timelineEngine.prevStep(get().isPlaying)
          syncFromEngines()
        },

        nextTopic: () => {
          pushConfig()
          timelineEngine.nextTopic(get().isPlaying)
          syncFromEngines()
        },

        prevTopic: () => {
          pushConfig()
          timelineEngine.prevTopic(get().isPlaying)
          syncFromEngines()
        },

        setAutoPlay: (autoPlay) => {
          set({ autoPlay })
          pushConfig()
        },

        setRate: (rate) => {
          set({ rate })
          pushConfig()
        },

        setLanguage: (language) => {
          set({ language })
          pushConfig()
        },

        setSubtitleMode: (subtitleMode) => set({ subtitleMode }),

        setAlexVoiceURI: (alexVoiceURI) => {
          set({ alexVoiceURI })
          pushConfig()
        },

        setKenVoiceURI: (kenVoiceURI) => {
          set({ kenVoiceURI })
          pushConfig()
        },

        refreshVoices: () => {
          set({
            availableVoices: speechEngine.refreshVoices(),
            speechSupported: speechEngine.isSupported(),
          })
        },

        clearHighlights: () => {
          highlightEngine.clear()
          syncFromEngines()
        },
      }
    },
    {
      name: 'k8s-lab-teaching-prefs',
      partialize: (state) => ({
        autoPlay: state.autoPlay,
        rate: state.rate,
        language: state.language,
        subtitleMode: state.subtitleMode,
        alexVoiceURI: state.alexVoiceURI,
        kenVoiceURI: state.kenVoiceURI,
      }),
    }
  )
)
