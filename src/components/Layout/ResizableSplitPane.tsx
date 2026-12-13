import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

interface ResizableSplitPaneProps {
  /** Unique localStorage key so each page remembers the user's preferred split ratio. */
  storageKey: string
  /** Default width percentage of the right pane on desktop (e.g. 48 = 48%). */
  defaultRightPercent?: number
  minRightPercent?: number
  maxRightPercent?: number
  left: ReactNode
  right: ReactNode
  /** Optional className for outer flex container. */
  className?: string
  /** Optional className for left pane wrapper. */
  leftClassName?: string
  /** Optional className for right pane wrapper. */
  rightClassName?: string
  /** Tooltip / aria-label for the drag handle. */
  handleLabel?: string
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function readStoredPercent(
  storageKey: string,
  fallback: number,
  min: number,
  max: number
): number {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return fallback
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) return fallback
    return clamp(parsed, min, max)
  } catch {
    return fallback
  }
}

export function ResizableSplitPane({
  storageKey,
  defaultRightPercent = 48,
  minRightPercent = 22,
  maxRightPercent = 75,
  left,
  right,
  className = '',
  leftClassName = '',
  rightClassName = '',
  handleLabel = '左右拖动调整「科技播客双人对谈」列宽（双击重置默认宽度）',
}: ResizableSplitPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [rightPercent, setRightPercent] = useState<number>(() =>
    readStoredPercent(storageKey, defaultRightPercent, minRightPercent, maxRightPercent)
  )
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, String(Math.round(rightPercent * 10) / 10))
    } catch {
      // Ignore storage quota / private mode failures
    }
  }, [storageKey, rightPercent])

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const container = containerRef.current
      if (!container) return
      const rect = container.getBoundingClientRect()
      if (rect.width <= 0) return
      const nextRightPercent = ((rect.right - clientX) / rect.width) * 100
      setRightPercent(clamp(nextRightPercent, minRightPercent, maxRightPercent))
    },
    [minRightPercent, maxRightPercent]
  )

  useEffect(() => {
    if (!isDragging) return
    const handlePointerMove = (event: PointerEvent) => {
      updateFromClientX(event.clientX)
    }
    const handlePointerUp = () => {
      setIsDragging(false)
    }
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
    }
  }, [isDragging, updateFromClientX])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setRightPercent((prev) => clamp(prev + 3, minRightPercent, maxRightPercent))
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      setRightPercent((prev) => clamp(prev - 3, minRightPercent, maxRightPercent))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setRightPercent(defaultRightPercent)
    }
  }

  return (
    <div
      ref={containerRef}
      className={`flex flex-col gap-3 lg:flex-row lg:gap-0 ${className}`}
    >
      {/* Left Pane */}
      <div className={`min-w-0 lg:flex-1 ${leftClassName}`}>{left}</div>

      {/* Desktop Draggable Splitter Handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={handleLabel}
        aria-valuenow={Math.round(rightPercent)}
        aria-valuemin={minRightPercent}
        aria-valuemax={maxRightPercent}
        tabIndex={0}
        title={handleLabel}
        onPointerDown={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDoubleClick={() => setRightPercent(defaultRightPercent)}
        onKeyDown={handleKeyDown}
        className={`group hidden w-3 shrink-0 cursor-col-resize items-center justify-center select-none lg:flex ${
          isDragging ? 'bg-sky-500/15' : 'hover:bg-sky-500/10'
        }`}
      >
        <span
          className={`h-14 w-1 rounded-full transition-colors ${
            isDragging
              ? 'bg-sky-500'
              : 'bg-slate-300 group-hover:bg-sky-500 dark:bg-slate-700 dark:group-hover:bg-sky-400'
          }`}
        />
      </div>

      {/* Right Pane (Podcast Dialogue & Inspector) */}
      <div
        className={`min-w-0 shrink-0 lg:w-[var(--split-right-width)] ${rightClassName}`}
        style={
          {
            '--split-right-width': `${rightPercent}%`,
          } as React.CSSProperties
        }
      >
        {right}
      </div>

      {/* Fullscreen transparent shield while dragging so Monaco / xterm / WebGL never steal pointer events */}
      {isDragging && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[9999] cursor-col-resize select-none"
        />
      )}
    </div>
  )
}
