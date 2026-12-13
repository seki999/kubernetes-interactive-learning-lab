import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { ThemeToggle } from '@/components/ThemeToggle'
import { NAV_ITEMS } from '@/constants/navigation'
import { SIMULATOR_DISCLAIMER } from '@/constants/disclaimer'
import { useTeachingStore } from '@/teaching'

export function MainLayout() {
  const location = useLocation()
  const isPlaying = useTeachingStore((s) => s.isPlaying)
  const stopSpeech = useTeachingStore((s) => s.stop)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // 页面切换时自动取消不再需要的语音朗读任务，防止跨页串音和任务泄漏。
  useEffect(() => {
    useTeachingStore.getState().stop()
  }, [location.pathname])

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/'
    return location.pathname === path || location.pathname.startsWith(`${path}/`)
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="切换导航菜单"
            onClick={() => setMobileNavOpen((v) => !v)}
            className="rounded-md border border-slate-300 px-2 py-1 text-xs md:hidden dark:border-slate-700"
          >
            菜单
          </button>
          <Link to="/" className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 text-xs font-extrabold text-white shadow-sm">
              K8s
            </span>
            <span className="text-sm font-bold sm:text-base">
              Kubernetes 中文交互学习实验室
            </span>
            <span className="hidden rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 sm:inline-block dark:bg-sky-950 dark:text-sky-300">
              2.0 沉浸版
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          {isPlaying && (
            <button
              type="button"
              onClick={stopSpeech}
              className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-200"
            >
              🔊 语音讲解中 · 点击停止
            </button>
          )}
          <ThemeToggle />
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <nav
          aria-label="主导航"
          className={`${
            mobileNavOpen
              ? 'absolute inset-y-0 left-0 z-30 block w-56 shadow-xl'
              : 'hidden'
          } shrink-0 border-r border-slate-200 bg-white p-3 md:static md:block md:w-52 dark:border-slate-800 dark:bg-slate-900`}
        >
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path)
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={() => setMobileNavOpen(false)}
                    className={`block rounded-md px-3 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <main className="min-w-0 flex-1 overflow-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      <footer className="shrink-0 border-t border-slate-200 bg-white px-4 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        {SIMULATOR_DISCLAIMER}
      </footer>
    </div>
  )
}
