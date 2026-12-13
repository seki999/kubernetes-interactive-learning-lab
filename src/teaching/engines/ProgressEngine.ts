import { useProgressStore } from '@/stores/useProgressStore'
import type { LastStudySession, ReviewPlanItem, WrongQuestionRecord } from '../types'

/**
 * ProgressEngine: facade over useProgressStore for recording teaching progress,
 * breakpoints, wrong questions, weak topics, and review plans.
 */
export class ProgressEngine {
  recordSession(session: Omit<LastStudySession, 'updatedAt'>): void {
    const store = useProgressStore.getState()
    store.touchStudyDay()
    store.setLastSession({
      ...session,
      updatedAt: new Date().toISOString(),
    })
  }

  saveBookmark(scriptId: string, stepIndex: number): void {
    useProgressStore.getState().saveScriptBookmark(scriptId, stepIndex)
  }

  getBookmark(scriptId: string): number {
    return useProgressStore.getState().scriptBookmarks[scriptId] ?? 0
  }

  markScriptDone(scriptId: string): void {
    useProgressStore.getState().markScriptCompleted(scriptId)
  }

  recordWrongQuestions(records: WrongQuestionRecord[]): void {
    useProgressStore.getState().recordWrongQuestions(records)
  }

  getWeakTopics(): Array<{ topic: string; count: number }> {
    const wrong = useProgressStore.getState().wrongQuestions.filter((q) => !q.reviewed)
    const counts = new Map<string, number>()
    for (const item of wrong) {
      counts.set(item.topic, (counts.get(item.topic) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count)
  }

  addReviewItem(item: Omit<ReviewPlanItem, 'id' | 'completed'>): void {
    useProgressStore.getState().addReviewPlanItem(item)
  }

  completeDailyTask(taskId: string): void {
    useProgressStore.getState().completeDailyTask(taskId)
  }
}

export const progressEngine = new ProgressEngine()
