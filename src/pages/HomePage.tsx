import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { SIMULATOR_DISCLAIMER } from '@/constants/disclaimer'
import { COURSES } from '@/data/courses/courses'
import { LABS } from '@/data/labs/labs'
import {
  COURSE_TEACHING_SCRIPTS,
  FULL_CLUSTER_GUIDED_TOUR_SCRIPT,
  TERMINAL_COMMAND_SCRIPTS,
  TRACE_SCENARIO_SCRIPTS,
} from '@/data/teaching'
import { TeachingPlayer } from '@/components/Teaching/TeachingPlayer'
import { RichQuizPanel } from '@/components/Teaching/RichQuizPanel'
import { useProgressStore } from '@/stores/useProgressStore'
import type { RichQuizQuestion, TeachingScript } from '@/teaching'

const DAILY_TASKS = [
  {
    id: 'cluster-3d',
    title: '在 3D 动态架构中巡游 25 个核心组件并区分 4 类连线',
    route: '/cluster?view=3d',
  },
  {
    id: 'terminal-practice',
    title: '在 kubectl 终端完成 1 次命令跟练或实战任务',
    route: '/terminal',
  },
  {
    id: 'yaml-apply',
    title: '在 YAML 实验室完成 1 次填空/排错并真实 Apply',
    route: '/yaml-lab',
  },
  {
    id: 'trace-replay',
    title: '在请求追踪器中一键触发并重播 1 条 3D Trace 链路',
    route: '/traces',
  },
  {
    id: 'course-study',
    title: '收听 1 节 Alex & Ken 双人精讲课程并完成知识检查',
    route: '/courses',
  },
]

const PODCAST_EPISODES: TeachingScript[] = [
  FULL_CLUSTER_GUIDED_TOUR_SCRIPT,
  COURSE_TEACHING_SCRIPTS['kubernetes-architecture'],
  COURSE_TEACHING_SCRIPTS['deployment-and-replicaset'],
  COURSE_TEACHING_SCRIPTS['service-basics'],
  COURSE_TEACHING_SCRIPTS['hpa'],
  TRACE_SCENARIO_SCRIPTS['rolling-update'],
  TRACE_SCENARIO_SCRIPTS['image-pull-backoff'],
  TERMINAL_COMMAND_SCRIPTS['get'],
].filter((item): item is TeachingScript => Boolean(item))

export function HomePage() {
  const completedCourseIds = useProgressStore((s) => s.completedCourseIds)
  const masteredCourseIds = useProgressStore((s) => s.masteredCourseIds)
  const completedLabIds = useProgressStore((s) => s.completedLabIds)
  const streakDays = useProgressStore((s) => s.streakDays)
  const lastSession = useProgressStore((s) => s.lastSession)
  const wrongQuestions = useProgressStore((s) => s.wrongQuestions)
  const reviewPlan = useProgressStore((s) => s.reviewPlan)
  const dailyTasksCompleted = useProgressStore((s) => s.dailyTasksCompleted)
  const addReviewPlanItem = useProgressStore((s) => s.addReviewPlanItem)
  const toggleReviewPlanItem = useProgressStore((s) => s.toggleReviewPlanItem)
  const removeReviewPlanItem = useProgressStore((s) => s.removeReviewPlanItem)
  const completeDailyTask = useProgressStore((s) => s.completeDailyTask)

  const [showPodcastStudio, setShowPodcastStudio] = useState(false)
  const [selectedEpisodeId, setSelectedEpisodeId] = useState(PODCAST_EPISODES[0].id)
  const [showQuickQuiz, setShowQuickQuiz] = useState(false)
  const [planTitle, setPlanTitle] = useState('')
  const [planTopic, setPlanTopic] = useState('Deployment 与滚动更新')
  const [planRoute, setPlanRoute] = useState('/courses/rolling-update-and-rollback')

  const todayKey = new Date().toISOString().slice(0, 10)
  const completedToday = dailyTasksCompleted[todayKey] ?? []

  const weakTopics = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of wrongQuestions) {
      if (item.reviewed) continue
      counts.set(item.topic, (counts.get(item.topic) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count)
  }, [wrongQuestions])
  const unreviewedWrong = useMemo(
    () => wrongQuestions.filter((q) => !q.reviewed),
    [wrongQuestions]
  )

  const activeEpisode =
    PODCAST_EPISODES.find((ep) => ep.id === selectedEpisodeId) ?? PODCAST_EPISODES[0]

  // Curated cross-topic diagnostic quiz featuring multiple question formats
  const quickCheckQuestions: RichQuizQuestion[] = useMemo(() => {
    const picked: RichQuizQuestion[] = []
    for (const cid of [
      'kubernetes-architecture',
      'pod-basics',
      'deployment-and-replicaset',
      'service-basics',
      'comprehensive-practice',
    ]) {
      const qs = COURSE_TEACHING_SCRIPTS[cid]?.quiz ?? []
      if (qs.length > 0) picked.push(qs[qs.length - 1])
    }
    return picked
  }, [])

  const overallPercent = Math.round(
    ((completedCourseIds.length + completedLabIds.length) /
      (COURSES.length + LABS.length)) *
      100
  )

  const handleAddPlan = (e: React.FormEvent) => {
    e.preventDefault()
    if (!planTitle.trim()) return
    addReviewPlanItem({
      title: planTitle.trim(),
      topic: planTopic.trim() || '综合复习',
      targetRoute: planRoute,
      dueDate: todayKey,
    })
    setPlanTitle('')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-10">
      {/* Original Hero + Version 2.0 Badge */}
      <section>
        <p className="text-sm font-semibold tracking-wide text-sky-600 dark:text-sky-400">
          在动手之前，先理解它为什么诞生 · 2.0 沉浸式双人语音与 3D 架构升级
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Kubernetes 中文交互学习实验室
        </h1>
        <p className="mt-3 max-w-3xl text-slate-600 dark:text-slate-300">
          一个完全基于前端技术实现的 Kubernetes 中文交互式学习网站：不依赖后端服务器、
          不依赖数据库、不连接真实 Kubernetes
          集群，所有操作均在浏览器中模拟完成。现已全面升级为集 3D 动态架构、Alex &amp; Ken
          双人技术对话、Web Speech
          语音朗读、交互实战与多题型知识检查于一体的沉浸式云原生学习平台。
        </p>
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
          {SIMULATOR_DISCLAIMER}
        </p>
      </section>

      {/* Version 2.0 Resume & Daily Dashboard */}
      <section className="grid gap-4 lg:grid-cols-3">
        {/* Resume Last Learning */}
        <div className="flex flex-col justify-between rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50 to-indigo-50 p-4 dark:border-sky-900 dark:from-sky-950/40 dark:to-indigo-950/30">
          <div>
            <p className="text-xs font-bold tracking-wide text-sky-700 uppercase dark:text-sky-300">
              继续上次学习
            </p>
            <h2 className="mt-1.5 text-lg font-bold">
              {lastSession ? lastSession.title : '开始你的 3D Kubernetes 之旅'}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {lastSession
                ? `上次学习时间：${new Date(lastSession.updatedAt).toLocaleString()}`
                : '推荐先从 3D 动态架构全景巡游或第 1 课开始。'}
            </p>
          </div>
          <Link
            to={lastSession?.route ?? '/cluster?view=3d'}
            className="mt-4 inline-flex w-fit items-center rounded-md bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700"
          >
            {lastSession ? '继续上次进度 →' : '进入 3D 动态集群 →'}
          </Link>
        </div>

        {/* Learning Progress Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 uppercase">学习进度统计</p>
            <Link
              to="/progress"
              className="text-xs text-sky-600 hover:underline dark:text-sky-400"
            >
              详细看板 →
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
              <p className="text-slate-500">总体进度</p>
              <p className="mt-0.5 text-lg font-bold text-sky-600 dark:text-sky-400">
                {overallPercent}%
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
              <p className="text-slate-500">连续学习</p>
              <p className="mt-0.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {streakDays} 天
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
              <p className="text-slate-500">课程完成 / 已掌握</p>
              <p className="mt-0.5 font-bold">
                {completedCourseIds.length}/{COURSES.length} · ★{masteredCourseIds.length}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
              <p className="text-slate-500">实验完成</p>
              <p className="mt-0.5 font-bold">
                {completedLabIds.length}/{LABS.length}
              </p>
            </div>
          </div>
        </div>

        {/* Today's Learning Tasks */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 uppercase">今日学习任务</p>
            <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              {completedToday.length}/{DAILY_TASKS.length}
            </span>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs">
            {DAILY_TASKS.map((task) => {
              const done = completedToday.includes(task.id)
              return (
                <li key={task.id} className="flex items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => completeDailyTask(task.id)}
                    />
                    <span className={done ? 'text-slate-400 line-through' : ''}>
                      {task.title}
                    </span>
                  </label>
                  <Link
                    to={task.route}
                    className="shrink-0 text-sky-600 hover:underline dark:text-sky-400"
                  >
                    前往
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* 6 Core Immersive Learning Entries */}
      <section>
        <h2 className="text-lg font-bold">沉浸式学习入口</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            to="/cluster?view=3d"
            className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-sky-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="rounded bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
              3D 动态架构
            </span>
            <h3 className="mt-2 font-bold">3D 集群学习入口</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              25 种代码生成 3D 组件、爆炸视图、4 类连接线粒子流、自动巡游与实时集群联动。
            </p>
          </Link>

          <button
            type="button"
            onClick={() => setShowPodcastStudio((v) => !v)}
            className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-violet-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="rounded bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              Alex &amp; Ken
            </span>
            <h3 className="mt-2 font-bold">双人技术播客入口</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              中英双语技术对谈，支持双角色语音朗读、双语字幕与点击展开播客演播室。
            </p>
          </button>

          <Link
            to="/terminal"
            className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-emerald-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              26 条命令
            </span>
            <h3 className="mt-2 font-bold">命令实战入口</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              自动输入演示、教学/跟练/独立/考试四模式，真实模拟输出与等价命令判定。
            </p>
          </Link>

          <Link
            to="/yaml-lab"
            className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              17 种资源
            </span>
            <h3 className="mt-2 font-bold">YAML 实战入口</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Monaco 逐行语音高亮、填空练习、错配修复、从零编写与真实 Diff 校验。
            </p>
          </Link>

          <Link
            to="/traces"
            className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-amber-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              14 大场景
            </span>
            <h3 className="mt-2 font-bold">Trace 运行原理入口</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              3D 请求流向动画、事件时间轴、真实 K8s 原理与模拟器简化对照说明。
            </p>
          </Link>

          <button
            type="button"
            onClick={() => setShowQuickQuiz((v) => !v)}
            className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-rose-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
              8 种题型
            </span>
            <h3 className="mt-2 font-bold">知识检查入口</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              单选/多选/判断/命令输入/YAML
              填空/故障分析/组件关系/集群验证，自动记入错题本。
            </p>
          </button>
        </div>
      </section>

      {/* Expandable Dual-Speaker Tech Podcast Studio */}
      {showPodcastStudio && (
        <section className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/40 p-4 dark:border-violet-900 dark:bg-violet-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Alex &amp; Ken 双人技术播客演播室</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                精选热门架构专题与排障实录，全部为本地预生成中英双语脚本，点击“播放朗读”即可收听。
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPodcastStudio(false)}
              className="rounded border border-slate-300 px-2.5 py-1 text-xs dark:border-slate-700"
            >
              收起播客
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {PODCAST_EPISODES.map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => setSelectedEpisodeId(ep.id)}
                className={`rounded-full px-3 py-1 font-medium ${
                  activeEpisode.id === ep.id
                    ? 'bg-violet-600 text-white'
                    : 'bg-white text-slate-700 hover:bg-violet-100 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {ep.title}
              </button>
            ))}
          </div>

          <TeachingPlayer script={activeEpisode} />
        </section>
      )}

      {/* Expandable Quick Multi-Type Knowledge Check */}
      {showQuickQuiz && (
        <section className="space-y-3 rounded-2xl border border-rose-200 bg-white p-4 dark:border-rose-900 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">综合多题型知识快速体检</h2>
            <button
              type="button"
              onClick={() => setShowQuickQuiz(false)}
              className="rounded border border-slate-300 px-2.5 py-1 text-xs dark:border-slate-700"
            >
              收起体检
            </button>
          </div>
          <RichQuizPanel moduleId="home-quick-check" questions={quickCheckQuestions} />
        </section>
      )}

      {/* Wrong Questions & Custom Review Plan */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">错题及薄弱知识点</h2>
            <Link
              to="/progress"
              className="text-xs text-sky-600 hover:underline dark:text-sky-400"
            >
              管理全部错题 →
            </Link>
          </div>
          {unreviewedWrong.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              当前暂无未复习错题。前往课程知识检查或终端考试模式检验掌握情况吧！
            </p>
          ) : (
            <div className="mt-2 space-y-2 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {weakTopics.slice(0, 6).map((w) => (
                  <span
                    key={w.topic}
                    className="rounded-full bg-rose-100 px-2.5 py-0.5 font-medium text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                  >
                    {w.topic}（{w.count}）
                  </span>
                ))}
              </div>
              <ul className="space-y-1.5">
                {unreviewedWrong.slice(0, 3).map((q) => (
                  <li
                    key={q.id}
                    className="rounded-md bg-slate-50 p-2 dark:bg-slate-800/70"
                  >
                    <p className="font-medium">{q.questionZh}</p>
                    <p className="mt-0.5 text-slate-500">
                      参考答案：{q.correctAnswerSummary}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">自定义复习计划</h2>
          <form onSubmit={handleAddPlan} className="mt-2 flex flex-wrap gap-2 text-xs">
            <input
              type="text"
              aria-label="复习计划标题"
              value={planTitle}
              onChange={(e) => setPlanTitle(e.target.value)}
              placeholder="例如：重练 Deployment 滚动更新与回滚"
              className="min-w-0 flex-1 rounded-md border border-slate-300 bg-transparent px-2.5 py-1.5 dark:border-slate-700"
            />
            <select
              aria-label="复习跳转页面"
              value={planRoute}
              onChange={(e) => {
                setPlanRoute(e.target.value)
                const map: Record<string, string> = {
                  '/cluster?view=3d': '3D 集群架构',
                  '/terminal': 'kubectl 命令实战',
                  '/yaml-lab': 'YAML 编写与排错',
                  '/traces': '请求追踪原理',
                  '/courses/rolling-update-and-rollback': 'Deployment 与滚动更新',
                }
                setPlanTopic(map[e.target.value] ?? '综合复习')
              }}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="/courses/rolling-update-and-rollback">课程复习</option>
              <option value="/cluster?view=3d">3D 集群</option>
              <option value="/terminal">kubectl 终端</option>
              <option value="/yaml-lab">YAML 实验室</option>
              <option value="/traces">请求追踪器</option>
            </select>
            <button
              type="submit"
              className="rounded-md bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-700"
            >
              加入计划
            </button>
          </form>

          {reviewPlan.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              尚未添加自定义复习计划，可结合薄弱知识点创建个人复习清单。
            </p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-xs">
              {reviewPlan.slice(0, 5).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-2.5 py-1.5 dark:border-slate-800"
                >
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => toggleReviewPlanItem(item.id)}
                    />
                    <span className={item.completed ? 'text-slate-400 line-through' : ''}>
                      {item.title}
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <Link
                      to={item.targetRoute}
                      className="text-sky-600 hover:underline dark:text-sky-400"
                    >
                      去复习
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeReviewPlanItem(item.id)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      删除
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Preserved Original Kubernetes History & CNCF Section */}
      <section
        aria-labelledby="kubernetes-history-heading"
        className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-sm dark:border-sky-900/80 dark:bg-slate-900"
      >
        <div className="bg-gradient-to-br from-sky-600 via-blue-700 to-indigo-800 px-6 py-7 text-white sm:px-8">
          <p className="text-sm font-semibold text-sky-100">KUBERNETES 的历史背景</p>
          <h2
            id="kubernetes-history-heading"
            className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            从 Google 内部经验，到云原生时代的公共基础设施
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-sky-50 sm:text-base">
            Kubernetes 诞生于 Google，但今天并不属于某一家商业公司。它由 Google
            在容器化浪潮兴起时发起并开源，随后捐赠给 Linux Foundation
            旗下的云原生计算基金会（CNCF），由全球社区共同治理。
          </p>
        </div>

        <div className="space-y-8 p-6 sm:p-8">
          <div>
            <h3 className="text-lg font-semibold">它诞生在什么时代？</h3>
            <p className="mt-2 leading-7 text-slate-600 dark:text-slate-300">
              2013—2014 年，Docker
              让应用打包和单机运行容器变得简单，微服务与公有云也快速发展。但当成百上千个容器分布在许多服务器上时，
              “把容器跑起来”已经不够：团队还要处理调度、故障恢复、扩缩容、发布、网络和存储。Google
              把多年运行内部集群管理系统 Borg 的经验带到开源世界，Kubernetes
              因而成为面向多主机、生产级容器管理的新一代系统。
            </p>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute top-3 right-0 left-0 hidden h-px bg-slate-200 md:block dark:bg-slate-700"
            />
            <ol className="relative grid gap-5 md:grid-cols-5">
              <li>
                <div className="mb-3 h-6 w-6 rounded-full border-4 border-white bg-sky-500 shadow-sm dark:border-slate-900" />
                <p className="text-sm font-bold text-sky-700 dark:text-sky-400">2013</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Docker 推动容器普及；Google 团队开始构思开放的集群编排器。
                </p>
              </li>
              <li>
                <div className="mb-3 h-6 w-6 rounded-full border-4 border-white bg-sky-500 shadow-sm dark:border-slate-900" />
                <p className="text-sm font-bold text-sky-700 dark:text-sky-400">2014</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Google 正式开源 Kubernetes，名称来自希腊语“舵手”。
                </p>
              </li>
              <li>
                <div className="mb-3 h-6 w-6 rounded-full border-4 border-white bg-sky-500 shadow-sm dark:border-slate-900" />
                <p className="text-sm font-bold text-sky-700 dark:text-sky-400">2015</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  1.0 发布；Google 将项目捐赠给新成立的 CNCF。
                </p>
              </li>
              <li>
                <div className="mb-3 h-6 w-6 rounded-full border-4 border-white bg-sky-500 shadow-sm dark:border-slate-900" />
                <p className="text-sm font-bold text-sky-700 dark:text-sky-400">2018</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Kubernetes 成为 CNCF 首个毕业项目，进入成熟阶段。
                </p>
              </li>
              <li>
                <div className="mb-3 h-6 w-6 rounded-full border-4 border-white bg-indigo-500 shadow-sm dark:border-slate-900" />
                <p className="text-sm font-bold text-indigo-700 dark:text-indigo-400">
                  今天
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  成为跨云、数据中心、边缘与 AI 基础设施的通用编排层。
                </p>
              </li>
            </ol>
          </div>

          <div>
            <h3 className="text-lg font-semibold">它解决了什么问题？</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <article className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
                <p className="font-semibold">自动调度</p>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  根据资源需求，把容器化工作负载放到合适的机器上。
                </p>
              </article>
              <article className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
                <p className="font-semibold">自愈与伸缩</p>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  持续对齐期望状态，重启失败实例，并按需求扩缩副本。
                </p>
              </article>
              <article className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
                <p className="font-semibold">稳定交付</p>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  通过声明式配置、滚动更新和回滚，降低大规模发布风险。
                </p>
              </article>
              <article className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
                <p className="font-semibold">统一抽象</p>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  统一计算、网络、存储与配置接口，提高跨环境可移植性。
                </p>
              </article>
            </div>
          </div>

          <div className="grid gap-5 rounded-xl border border-emerald-200 bg-emerald-50 p-5 md:grid-cols-[auto_1fr] dark:border-emerald-900 dark:bg-emerald-950/30">
            <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
              <span className="text-2xl font-bold">82%</span>
              <span className="text-[10px] font-semibold">生产使用</span>
            </div>
            <div>
              <h3 className="text-lg font-semibold">今天在全球容器生态中的地位</h3>
              <p className="mt-2 leading-7 text-slate-700 dark:text-slate-300">
                Kubernetes 已从“新兴编排工具”发展为事实上的容器编排标准和云原生生态核心。
                主流公有云、企业软件、网络、存储、安全、可观测性与开发工具都围绕其 API
                提供产品或集成。CNCF 2025 年度调查显示，受访的容器用户中有 82%
                已在生产环境运行
                Kubernetes；这说明其广泛采用程度，但不等同于商业市场份额。
              </p>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                资料来源：
                <a
                  href="https://kubernetes.io/blog/2024/06/06/10-years-of-kubernetes/"
                  className="ml-1 text-sky-700 hover:underline dark:text-sky-400"
                  target="_blank"
                  rel="noreferrer"
                >
                  Kubernetes 十周年回顾
                </a>
                <span aria-hidden="true"> · </span>
                <a
                  href="https://www.cncf.io/projects/kubernetes/"
                  className="text-sky-700 hover:underline dark:text-sky-400"
                  target="_blank"
                  rel="noreferrer"
                >
                  CNCF 项目档案
                </a>
                <span aria-hidden="true"> · </span>
                <a
                  href="https://www.cncf.io/announcements/2026/01/20/kubernetes-established-as-the-de-facto-operating-system-for-ai-as-production-use-hits-82-in-2025-cncf-annual-cloud-native-survey/"
                  className="text-sky-700 hover:underline dark:text-sky-400"
                  target="_blank"
                  rel="noreferrer"
                >
                  CNCF 2025 年度调查
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Preserved Original Functional Index Section */}
      <section className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <h2 className="text-lg font-semibold">平台完整功能导航（2.0 沉浸版）</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          保留全部原有虚拟集群核心、交互工具、32 节课程、28 个实验与 20 个故障场景，并新增
          3D 架构与双人语音教学引擎：
        </p>
        <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
          <li>
            <Link
              to="/cluster"
              className="text-sky-600 hover:underline dark:text-sky-400"
            >
              虚拟集群（3D + 2D + 列表）
            </Link>
            ：浏览 3D 架构、2D 拓扑与详情面板
          </li>
          <li>
            <Link
              to="/terminal"
              className="text-sky-600 hover:underline dark:text-sky-400"
            >
              kubectl 终端
            </Link>
            ：教学、跟练、独立与考试四模式命令行实战
          </li>
          <li>
            <Link
              to="/yaml-lab"
              className="text-sky-600 hover:underline dark:text-sky-400"
            >
              YAML 实验室
            </Link>
            ：逐行高亮精讲、填空/排错练习与 Diff 应用
          </li>
          <li>
            <Link to="/traces" className="text-sky-600 hover:underline dark:text-sky-400">
              请求追踪器
            </Link>
            ：14 大场景 3D 链路与实时事件追踪
          </li>
          <li>
            <Link
              to="/courses"
              className="text-sky-600 hover:underline dark:text-sky-400"
            >
              课程中心
            </Link>
            ：32 节完整双人语音课程与多题型检查
          </li>
          <li>
            <Link
              to="/designer"
              className="text-sky-600 hover:underline dark:text-sky-400"
            >
              拖拽式架构设计器
            </Link>
            ：拖拽创建资源节点
          </li>
          <li>
            <Link to="/labs" className="text-sky-600 hover:underline dark:text-sky-400">
              实验任务
            </Link>
            ：28 个动手实战任务自动评分
          </li>
          <li>
            <Link
              to="/fault-lab"
              className="text-sky-600 hover:underline dark:text-sky-400"
            >
              故障实验室
            </Link>
            ：20 个故障注入与一键修复排障演练
          </li>
        </ul>
      </section>
    </div>
  )
}
