import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  LastStudySession,
  ReviewPlanItem,
  WrongQuestionRecord,
} from '@/teaching/types'

export interface QuizResult {
  correct: number
  total: number
}

interface ProgressState {
  completedCourseIds: string[]
  masteredCourseIds: string[]
  quizResults: Record<string, QuizResult>
  completedLabIds: string[]
  labScores: Record<string, number>
  /** 最近一次学习日期（YYYY-MM-DD），用于计算连续学习天数。 */
  lastStudyDate: string | null
  streakDays: number

  /** 2.0 沉浸式教学扩展：断点续学、错题记录、复习计划、脚本进度 */
  lastSession: LastStudySession | null
  scriptBookmarks: Record<string, number>
  completedScriptIds: string[]
  wrongQuestions: WrongQuestionRecord[]
  reviewPlan: ReviewPlanItem[]
  dailyTasksCompleted: Record<string, string[]>

  markCourseCompleted: (courseId: string) => void
  toggleCourseMastered: (courseId: string) => void
  recordQuizResult: (courseId: string, result: QuizResult) => void
  markLabCompleted: (labId: string, score: number) => void
  touchStudyDay: () => void

  setLastSession: (session: LastStudySession) => void
  saveScriptBookmark: (scriptId: string, stepIndex: number) => void
  markScriptCompleted: (scriptId: string) => void
  recordWrongQuestions: (records: WrongQuestionRecord[]) => void
  markWrongQuestionReviewed: (id: string) => void
  removeWrongQuestion: (id: string) => void
  addReviewPlanItem: (item: Omit<ReviewPlanItem, 'id' | 'completed'>) => void
  toggleReviewPlanItem: (id: string) => void
  removeReviewPlanItem: (id: string) => void
  completeDailyTask: (taskId: string) => void

  resetProgress: () => void
}

function todayString(): string {
  return new Date().toISOString().slice(0, 10)
}

function daysBetween(a: string, b: string): number {
  const msPerDay = 24 * 60 * 60 * 1000
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / msPerDay)
}

const initialState = {
  completedCourseIds: [] as string[],
  masteredCourseIds: [] as string[],
  quizResults: {} as Record<string, QuizResult>,
  completedLabIds: [] as string[],
  labScores: {} as Record<string, number>,
  lastStudyDate: null as string | null,
  streakDays: 0,
  lastSession: null as LastStudySession | null,
  scriptBookmarks: {} as Record<string, number>,
  completedScriptIds: [] as string[],
  wrongQuestions: [] as WrongQuestionRecord[],
  reviewPlan: [] as ReviewPlanItem[],
  dailyTasksCompleted: {} as Record<string, string[]>,
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      ...initialState,

      markCourseCompleted: (courseId) =>
        set((state) =>
          state.completedCourseIds.includes(courseId)
            ? state
            : { completedCourseIds: [...state.completedCourseIds, courseId] }
        ),

      toggleCourseMastered: (courseId) =>
        set((state) => {
          const exists = state.masteredCourseIds.includes(courseId)
          return {
            masteredCourseIds: exists
              ? state.masteredCourseIds.filter((id) => id !== courseId)
              : [...state.masteredCourseIds, courseId],
            completedCourseIds:
              !exists && !state.completedCourseIds.includes(courseId)
                ? [...state.completedCourseIds, courseId]
                : state.completedCourseIds,
          }
        }),

      recordQuizResult: (courseId, result) =>
        set((state) => ({
          quizResults: { ...state.quizResults, [courseId]: result },
        })),

      markLabCompleted: (labId, score) =>
        set((state) => ({
          completedLabIds: state.completedLabIds.includes(labId)
            ? state.completedLabIds
            : [...state.completedLabIds, labId],
          labScores: { ...state.labScores, [labId]: score },
        })),

      touchStudyDay: () =>
        set((state) => {
          const today = todayString()
          if (state.lastStudyDate === today) {
            return state
          }
          const gap = state.lastStudyDate ? daysBetween(state.lastStudyDate, today) : null
          const nextStreak = gap === 1 ? state.streakDays + 1 : 1
          return { lastStudyDate: today, streakDays: nextStreak }
        }),

      setLastSession: (session) => set({ lastSession: session }),

      saveScriptBookmark: (scriptId, stepIndex) =>
        set((state) => ({
          scriptBookmarks: { ...state.scriptBookmarks, [scriptId]: stepIndex },
        })),

      markScriptCompleted: (scriptId) =>
        set((state) =>
          state.completedScriptIds.includes(scriptId)
            ? state
            : { completedScriptIds: [...state.completedScriptIds, scriptId] }
        ),

      recordWrongQuestions: (records) =>
        set((state) => {
          if (records.length === 0) return state
          const merged = [...state.wrongQuestions]
          for (const rec of records) {
            const idx = merged.findIndex((existing) => existing.id === rec.id)
            if (idx >= 0) {
              merged[idx] = rec
            } else {
              merged.unshift(rec)
            }
          }
          return { wrongQuestions: merged.slice(0, 200) }
        }),

      markWrongQuestionReviewed: (id) =>
        set((state) => ({
          wrongQuestions: state.wrongQuestions.map((item) =>
            item.id === id ? { ...item, reviewed: true } : item
          ),
        })),

      removeWrongQuestion: (id) =>
        set((state) => ({
          wrongQuestions: state.wrongQuestions.filter((item) => item.id !== id),
        })),

      addReviewPlanItem: (item) =>
        set((state) => ({
          reviewPlan: [
            {
              ...item,
              id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              completed: false,
            },
            ...state.reviewPlan,
          ],
        })),

      toggleReviewPlanItem: (id) =>
        set((state) => ({
          reviewPlan: state.reviewPlan.map((item) =>
            item.id === id ? { ...item, completed: !item.completed } : item
          ),
        })),

      removeReviewPlanItem: (id) =>
        set((state) => ({
          reviewPlan: state.reviewPlan.filter((item) => item.id !== id),
        })),

      completeDailyTask: (taskId) =>
        set((state) => {
          const today = todayString()
          const current = state.dailyTasksCompleted[today] ?? []
          if (current.includes(taskId)) return state
          return {
            dailyTasksCompleted: {
              ...state.dailyTasksCompleted,
              [today]: [...current, taskId],
            },
          }
        }),

      resetProgress: () => set({ ...initialState }),
    }),
    { name: 'k8s-lab-progress' }
  )
)
