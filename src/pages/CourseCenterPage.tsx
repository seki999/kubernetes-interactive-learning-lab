import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { COURSES } from '@/data/courses/courses'
import { COURSE_TEACHING_SCRIPTS } from '@/data/teaching/courseTeachingData'
import { TeachingPlayer } from '@/components/Teaching/TeachingPlayer'
import { useProgressStore } from '@/stores/useProgressStore'
import type { TeachingScript } from '@/teaching'

type CourseFilter = 'all' | 'todo' | 'mastered' | 'verifiable'

export function CourseCenterPage() {
  const completedCourseIds = useProgressStore((state) => state.completedCourseIds)
  const masteredCourseIds = useProgressStore((state) => state.masteredCourseIds)
  const toggleCourseMastered = useProgressStore((state) => state.toggleCourseMastered)
  const scriptBookmarks = useProgressStore((state) => state.scriptBookmarks)
  const wrongQuestions = useProgressStore((state) => state.wrongQuestions)
  const lastSession = useProgressStore((state) => state.lastSession)

  const [filter, setFilter] = useState<CourseFilter>('all')
  const [search, setSearch] = useState('')
  const [showContinuousPlayer, setShowContinuousPlayer] = useState(false)

  const completedCount = completedCourseIds.length
  const masteredCount = masteredCourseIds.length
  const unreviewedWrongCount = wrongQuestions.filter((q) => !q.reviewed).length

  // Build continuous playback playlist across all 32 courses (summary + principle + demo)
  const continuousPlaylistScript: TeachingScript = useMemo(
    () => ({
      id: 'courses-continuous-playlist',
      refId: 'all-courses',
      category: 'course',
      title: `全部 ${COURSES.length} 节课程连续语音播客（Alex & Ken）`,
      titleEn: `Continuous ${COURSES.length}-Lesson Podcast Playlist`,
      summary: '连续收听全部 32 节 Kubernetes 课程的核心场景、原理与总结，支持断点续学。',
      summaryEn:
        'Listen continuously across all 32 Kubernetes courses with breakpoint resume.',
      steps: COURSES.flatMap((course) => {
        const s = COURSE_TEACHING_SCRIPTS[course.id]
        return s ? [s.steps[0], s.steps[2], s.steps[7]].filter(Boolean) : []
      }),
    }),
    []
  )

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase()
    return COURSES.filter((course) => {
      if (q && !course.title.toLowerCase().includes(q) && !course.id.includes(q)) {
        return false
      }
      if (filter === 'todo' && completedCourseIds.includes(course.id)) return false
      if (filter === 'mastered' && !masteredCourseIds.includes(course.id)) return false
      if (filter === 'verifiable' && !course.verification) return false
      return true
    })
  }, [search, filter, completedCourseIds, masteredCourseIds])

  const nextRecommendedCourse =
    COURSES.find((c) => !completedCourseIds.includes(c.id)) ?? COURSES[0]

  return (
    <div className="flex flex-col gap-4 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">课程中心 · 32 节沉浸式双人精讲</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            共 {COURSES.length} 节中文/双语课程，已完成 {completedCount} 节，已掌握{' '}
            {masteredCount} 节。每节课保留全部原有图文与架构图，并升级 Alex &amp; Ken
            双人朗读、3D 架构演示、命令实战、故障排查与多题型知识检查。
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowContinuousPlayer((v) => !v)}
            className="rounded-md bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-700"
          >
            {showContinuousPlayer ? '收起连续播放' : '▶ 32 课连续播客模式'}
          </button>
          <Link
            to={`/courses/${nextRecommendedCourse.id}`}
            className="rounded-md border border-sky-400 bg-sky-50 px-3 py-1.5 font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-300"
          >
            断点续学：第 {nextRecommendedCourse.index} 课 →
          </Link>
        </div>
      </div>

      {/* Breakpoint & Wrong Questions Summary Strip */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="font-semibold text-slate-500">断点续学</p>
          <p className="mt-1 text-sm font-bold">
            {lastSession?.route.startsWith('/courses/')
              ? lastSession.title
              : `推荐从第 ${nextRecommendedCourse.index} 课开始`}
          </p>
          <Link
            to={
              lastSession?.route.startsWith('/courses/')
                ? lastSession.route
                : `/courses/${nextRecommendedCourse.id}`
            }
            className="mt-1 inline-block text-sky-600 hover:underline dark:text-sky-400"
          >
            继续上次进度 →
          </Link>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="font-semibold text-slate-500">掌握进度</p>
          <p className="mt-1 text-sm font-bold">
            已掌握 {masteredCount} / {COURSES.length} 课（
            {Math.round((masteredCount / COURSES.length) * 100)}%）
          </p>
          <p className="mt-1 text-slate-500">点击任意课程卡片上的“已掌握”即可标记</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="font-semibold text-slate-500">错题本与薄弱点</p>
          <p className="mt-1 text-sm font-bold">待复习错题 {unreviewedWrongCount} 道</p>
          <Link
            to="/progress"
            className="mt-1 inline-block text-sky-600 hover:underline dark:text-sky-400"
          >
            前往查看错题与复习计划 →
          </Link>
        </div>
      </div>

      {showContinuousPlayer && (
        <TeachingPlayer script={continuousPlaylistScript} compact />
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', `全部 (${COURSES.length})`],
              ['todo', `未完成 (${COURSES.length - completedCount})`],
              ['mastered', `已掌握 (${masteredCount})`],
              ['verifiable', '含实战校验'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-full px-3 py-1 font-medium ${
                filter === id
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <input
          type="text"
          aria-label="搜索课程"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索课程名称（如 Pod / HPA / Ingress）"
          className="w-60 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredCourses.map((course) => {
          const completed = completedCourseIds.includes(course.id)
          const mastered = masteredCourseIds.includes(course.id)
          const scriptId = `course-${course.id}`
          const bookmark = scriptBookmarks[scriptId] ?? 0
          return (
            <li
              key={course.id}
              className={`flex flex-col justify-between rounded-lg border p-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                mastered
                  ? 'border-sky-400 bg-sky-50/30 dark:border-sky-700 dark:bg-sky-950/20'
                  : completed
                    ? 'border-emerald-300 dark:border-emerald-700'
                    : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <Link to={`/courses/${course.id}`} className="block">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>第 {course.index} 课</span>
                  <div className="flex items-center gap-1.5">
                    {bookmark > 0 && (
                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        已读至第 {bookmark + 1} 句
                      </span>
                    )}
                    {mastered && (
                      <span className="font-semibold text-sky-600 dark:text-sky-400">
                        ★ 已掌握
                      </span>
                    )}
                    {completed && !mastered && (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        已完成
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                  {course.title}
                </div>
                {!course.verification && (
                  <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                    讲解型课程（暂不支持在虚拟集群中直接校验）
                  </div>
                )}
              </Link>

              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs dark:border-slate-800">
                <Link
                  to={`/courses/${course.id}`}
                  className="font-medium text-sky-600 hover:underline dark:text-sky-400"
                >
                  进入学习 →
                </Link>
                <button
                  type="button"
                  onClick={() => toggleCourseMastered(course.id)}
                  className={`rounded px-2 py-0.5 text-[11px] ${
                    mastered
                      ? 'bg-sky-600 text-white'
                      : 'border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {mastered ? '已掌握' : '标记掌握'}
                </button>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
