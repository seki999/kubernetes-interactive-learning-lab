import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useEtcdStore } from '@/kubernetes/api-server/store'
import { useThemeStore } from '@/stores/useThemeStore'
import { ResourceDetailPanel } from '@/components/ResourceDetailPanel'
import { ClusterTopology } from '@/components/Topology/ClusterTopology'
import { TeachingPlayer } from '@/components/Teaching/TeachingPlayer'
import {
  CLUSTER_COMPONENT_SCRIPTS,
  CLUSTER_COMPONENT_SPECS,
  FULL_CLUSTER_GUIDED_TOUR_SCRIPT,
} from '@/data/teaching/clusterComponentsScripts'
import { useTeachingStore, type CameraTarget, type TeachingScript } from '@/teaching'
import { runKubectlCommand } from '@/terminal/commands/runKubectlCommand'
import {
  buildCluster3DSceneGraph,
  DEFAULT_VISIBLE_LAYERS,
  getIsolatedTeachingClusterResources,
  RELATION_EDGE_STYLES,
  type Cluster3DNode,
  type Layer3D,
} from './sceneGraphBuilder'

const LazyCluster3DCanvas = lazy(() => import('./Cluster3DCanvas'))

function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return false
  }
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')
    )
  } catch {
    return false
  }
}

const LAYER_LABELS: Record<Layer3D, string> = {
  'control-plane': '控制平面',
  workload: '工作负载与 Pod',
  'node-runtime': 'Node 与运行时',
  network: '网络与入口',
  'config-storage': '配置与存储',
  namespace: 'Namespace 逻辑域',
}

interface Cluster3DViewProps {
  /** Compact mode for embedding synced mini 3D previews in Terminal / YAML / Traces / Courses. */
  compact?: boolean
  /** Override highlighted component IDs from parent (e.g. Trace step / YAML field). */
  externalHighlights?: string[]
  /** Optional height class override. */
  heightClassName?: string
  /** Hide the teaching player drawer when parent page already mounts TeachingPlayer. */
  hidePlayer?: boolean
}

export function Cluster3DView({
  compact = false,
  externalHighlights,
  heightClassName,
  hidePlayer = false,
}: Cluster3DViewProps) {
  const realResourcesMap = useEtcdStore((s) => s.resources)
  const theme = useThemeStore((s) => s.theme)
  const teachingHighlights = useTeachingStore((s) => s.highlights.components)
  const teachingCameraTarget = useTeachingStore((s) => s.cameraTarget)
  const activeAnimation = useTeachingStore((s) => s.activeAnimation)

  const [useTeachingSandbox, setUseTeachingSandbox] = useState(false)
  const [visibleLayers, setVisibleLayers] =
    useState<Record<Layer3D, boolean>>(DEFAULT_VISIBLE_LAYERS)
  const [exploded, setExploded] = useState(0)
  const [spacing, setSpacing] = useState(1)
  const [opacity, setOpacity] = useState(0.92)
  const [autoTour, setAutoTour] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [manualCameraTarget, setManualCameraTarget] = useState<CameraTarget | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [activeScript, setActiveScript] = useState<TeachingScript>(
    FULL_CLUSTER_GUIDED_TOUR_SCRIPT
  )
  const [showGuidedPanel, setShowGuidedPanel] = useState(!compact)
  const [showLabels, setShowLabels] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [webglFallback, setWebglFallback] = useState<boolean>(() => !isWebGLAvailable())
  const [cmdToast, setCmdToast] = useState<string | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Keep fullscreen layout state synced with native browser Fullscreen API (including Esc exit)
  useEffect(() => {
    const handleFsChange = () => {
      const el = wrapperRef.current
      setIsFullscreen(Boolean(el && document.fullscreenElement === el))
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        setIsFullscreen(false)
      }
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const activeResources = useMemo(
    () =>
      useTeachingSandbox
        ? getIsolatedTeachingClusterResources()
        : Object.values(realResourcesMap),
    [useTeachingSandbox, realResourcesMap]
  )

  const graph = useMemo(
    () =>
      buildCluster3DSceneGraph(activeResources, {
        exploded,
        spacing,
        visibleLayers,
      }),
    [activeResources, exploded, spacing, visibleLayers]
  )

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [graph.nodes, selectedNodeId]
  )

  const mergedHighlights = useMemo(() => {
    const merged = new Set<string>([...teachingHighlights, ...(externalHighlights ?? [])])
    return [...merged]
  }, [teachingHighlights, externalHighlights])

  const effectiveCameraTarget = manualCameraTarget ?? teachingCameraTarget

  const handleLocateSearch = useCallback(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return
    const found = graph.nodes.find(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        n.componentId.toLowerCase().includes(q) ||
        n.sublabel.toLowerCase().includes(q)
    )
    if (!found) return
    setSelectedNodeId(found.id)
    setAutoTour(false)
    setManualCameraTarget({
      position: [
        found.position[0] + 4.5,
        found.position[1] + 4.5,
        found.position[2] + 9.5,
      ],
      lookAt: found.position,
    })
  }, [searchQuery, graph.nodes])

  const handleSelectNode = useCallback((node: Cluster3DNode) => {
    setSelectedNodeId(node.id)
    setAutoTour(false)
    setManualCameraTarget({
      position: [node.position[0] + 4.5, node.position[1] + 4.2, node.position[2] + 9.2],
      lookAt: node.position,
    })
    const compScript = CLUSTER_COMPONENT_SCRIPTS[node.componentId]
    if (compScript) {
      setActiveScript(compScript)
    }
  }, [])

  const handleResetCamera = () => {
    setAutoTour(false)
    setManualCameraTarget({ position: [0, 12.5, 25.5], lookAt: [0, 4.2, 0.5] })
  }

  const handleFullscreen = () => {
    const el = wrapperRef.current
    if (!el) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {
        setIsFullscreen(false)
      })
    } else if (isFullscreen) {
      setIsFullscreen(false)
    } else if (typeof el.requestFullscreen === 'function') {
      el.requestFullscreen().catch(() => {
        // Fallback to viewport-filling CSS fullscreen if native API is blocked
        setIsFullscreen(true)
      })
    } else {
      setIsFullscreen(true)
    }
  }

  const handleRunTeachingCommand = (cmd: string) => {
    const res = runKubectlCommand(cmd)
    setCmdToast(`$ ${cmd}\n${res.lines.slice(0, 4).join('\n')}`)
  }

  const toggleLayer = (layer: Layer3D) => {
    setVisibleLayers((prev) => ({ ...prev, [layer]: !prev[layer] }))
  }

  const selectedSpec = selectedNode
    ? CLUSTER_COMPONENT_SPECS.find((s) => s.id === selectedNode.componentId)
    : undefined

  const showSideDrawer = !compact && (showGuidedPanel || Boolean(selectedNode))
  const fillContainer = !isFullscreen && heightClassName === 'h-full'
  const resolvedCanvasHeightClass =
    isFullscreen || fillContainer
      ? 'flex-1 min-h-0'
      : (heightClassName ?? (compact ? 'h-64' : 'h-[540px]'))

  return (
    <div
      ref={wrapperRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col gap-2 overflow-hidden bg-slate-100 p-3 text-slate-900 dark:bg-slate-950 dark:text-slate-100'
          : `flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60 ${
              compact ? 'gap-1.5 p-2' : 'gap-3 p-3'
            } ${fillContainer ? 'h-full min-h-0 overflow-hidden' : ''}`
      }
    >
      {/* Compact Slim HUD for embedded full-width 3D docks (Terminal / YAML / Traces / Courses) */}
      {compact && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="rounded bg-sky-600 px-2 py-0.5 font-semibold text-white">
              3D 动态集群实时联动
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              拖动旋转 · 滚轮缩放 · 点击组件查看详情
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`rounded border px-2 py-0.5 ${
                showLabels
                  ? 'border-slate-300 bg-white hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
                  : 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
              }`}
            >
              {showLabels ? '仅显高亮标签' : '显示全部标签'}
            </button>
            <button
              type="button"
              onClick={handleResetCamera}
              className="rounded border border-slate-300 bg-white px-2 py-0.5 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
            >
              重置视角
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              className={`rounded border px-2 py-0.5 font-medium ${
                isFullscreen
                  ? 'border-rose-500 bg-rose-600 text-white hover:bg-rose-700'
                  : 'border-slate-300 bg-white hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
              }`}
            >
              {isFullscreen ? '退出全屏' : '全屏'}
            </button>
          </div>
        </div>
      )}
      {/* Top HUD Controls */}
      {!compact && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-sky-600 px-2 py-1 font-semibold text-white">
              3D 动态 Kubernetes 架构
            </span>
            <button
              type="button"
              onClick={() => setUseTeachingSandbox((v) => !v)}
              className={`rounded-md border px-2.5 py-1 font-medium ${
                useTeachingSandbox
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {useTeachingSandbox
                ? '独立教学示例集群（不改实验数据）'
                : '实时虚拟集群驱动'}
            </button>
            <button
              type="button"
              onClick={() => {
                setManualCameraTarget(null)
                setAutoTour((v) => !v)
              }}
              className={`rounded-md border px-2.5 py-1 font-medium ${
                autoTour
                  ? 'border-emerald-500 bg-emerald-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {autoTour ? '停止自动巡游' : '摄像机自动巡游'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveScript(FULL_CLUSTER_GUIDED_TOUR_SCRIPT)
                setShowGuidedPanel(true)
              }}
              className="rounded-md border border-sky-400 bg-sky-50 px-2.5 py-1 font-medium text-sky-700 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-300"
            >
              25 组件双人巡讲
            </button>
            <button
              type="button"
              onClick={() => {
                if (showSideDrawer) {
                  setShowGuidedPanel(false)
                  setSelectedNodeId(null)
                } else {
                  setShowGuidedPanel(true)
                }
              }}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
            >
              {showSideDrawer ? '收起讲解栏' : '展开讲解栏'}
            </button>
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`rounded-md border px-2 py-1 ${
                showLabels
                  ? 'border-slate-300 bg-white hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
                  : 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
              }`}
            >
              {showLabels ? '仅显高亮标签' : '显示全部标签'}
            </button>
            <button
              type="button"
              onClick={handleResetCamera}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
            >
              重置视角
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              className={`rounded-md border px-2.5 py-1 font-medium ${
                isFullscreen
                  ? 'border-rose-500 bg-rose-600 text-white hover:bg-rose-700'
                  : 'border-slate-300 bg-white hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
              }`}
            >
              {isFullscreen ? '退出全屏' : '全屏'}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              aria-label="搜索3D组件"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleLocateSearch()
              }}
              placeholder="搜索组件定位 (如 api-server / pod)"
              className="w-48 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={handleLocateSearch}
              className="rounded-md bg-slate-800 px-2.5 py-1 text-white hover:bg-slate-700 dark:bg-slate-200 dark:text-slate-900"
            >
              定位
            </button>
          </div>
        </div>
      )}

      {/* Layer Toggles & Sliders */}
      {!compact && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-slate-500">分层开关：</span>
            {(Object.keys(LAYER_LABELS) as Layer3D[]).map((layer) => (
              <button
                key={layer}
                type="button"
                onClick={() => toggleLayer(layer)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                  visibleLayers[layer]
                    ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200'
                    : 'bg-slate-100 text-slate-400 line-through dark:bg-slate-800'
                }`}
              >
                {LAYER_LABELS[layer]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5">
              <span>爆炸视图</span>
              <input
                type="range"
                aria-label="爆炸视图"
                min={0}
                max={1}
                step={0.05}
                value={exploded}
                onChange={(e) => setExploded(Number(e.target.value))}
                className="w-20"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>间距</span>
              <input
                type="range"
                aria-label="模型间距"
                min={0.75}
                max={1.6}
                step={0.05}
                value={spacing}
                onChange={(e) => setSpacing(Number(e.target.value))}
                className="w-20"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>透明度</span>
              <input
                type="range"
                aria-label="透明度"
                min={0.35}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-20"
              />
            </label>
          </div>
        </div>
      )}

      {/* Main 3D Stage + Optional Detail/Teaching Panel */}
      <div
        className={
          isFullscreen || fillContainer
            ? 'flex min-h-0 flex-1 gap-3 overflow-hidden'
            : `grid gap-3 ${
                showSideDrawer ? 'lg:grid-cols-[minmax(0,1fr)_24.5rem]' : 'grid-cols-1'
              }`
        }
      >
        <div
          className={
            isFullscreen || fillContainer
              ? 'flex min-h-0 min-w-0 flex-1 flex-col gap-1.5'
              : 'flex flex-col gap-2'
          }
        >
          {webglFallback ? (
            <div
              className={`rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-800 dark:bg-amber-950/40 ${
                isFullscreen ? 'flex min-h-0 flex-1 flex-col' : ''
              }`}
            >
              <p className="font-semibold text-amber-800 dark:text-amber-300">
                当前浏览器环境未启用 WebGL，已自动降级为 2D
                交互拓扑图（保证功能完整可用，不出现空白页）。
              </p>
              {!compact &&
                typeof navigator !== 'undefined' &&
                !/jsdom/i.test(navigator.userAgent) && (
                  <div
                    className={isFullscreen ? 'mt-2 min-h-0 flex-1' : 'mt-2 h-[420px]'}
                  >
                    <ClusterTopology />
                  </div>
                )}
            </div>
          ) : (
            <Suspense
              fallback={
                <div
                  className={`flex items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950 ${resolvedCanvasHeightClass}`}
                >
                  正在按需加载 3D 架构引擎……
                </div>
              }
            >
              <LazyCluster3DCanvas
                graph={graph}
                opacity={opacity}
                highlightComponents={mergedHighlights}
                selectedNodeId={selectedNodeId}
                cameraTarget={effectiveCameraTarget}
                autoTour={autoTour}
                activeAnimation={activeAnimation}
                darkMode={theme === 'dark'}
                showLabels={showLabels}
                onSelectNode={handleSelectNode}
                onWebGLUnavailable={() => setWebglFallback(true)}
                heightClassName={resolvedCanvasHeightClass}
              />
            </Suspense>
          )}

          {/* Connection Type Legend */}
          <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="font-semibold">连线类型说明：</span>
            {Object.entries(RELATION_EDGE_STYLES).map(([key, style]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-0.5 w-4"
                  style={{
                    backgroundColor: style.dashed ? 'transparent' : style.color,
                    borderTop: style.dashed ? `2px dashed ${style.color}` : 'none',
                  }}
                />
                {style.labelZh}
              </span>
            ))}
            <span className="text-slate-400">
              · 共 {graph.nodes.length} 个 3D 模型 / {graph.edges.length} 条关系连线
            </span>
          </div>

          {cmdToast && (
            <pre className="shrink-0 overflow-x-auto rounded-lg bg-slate-900 p-2.5 font-mono text-xs text-emerald-300">
              {cmdToast}
            </pre>
          )}
        </div>

        {/* Right Side Panel: Selected Component Details + Dual-Speaker Teaching Player */}
        {showSideDrawer && (
          <div
            className={
              isFullscreen
                ? 'flex h-full w-[420px] max-w-[38vw] shrink-0 flex-col gap-3 overflow-y-auto pr-0.5'
                : 'flex max-h-[76vh] min-h-[520px] flex-col gap-3 overflow-auto'
            }
          >
            {selectedNode && (
              <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                      {selectedNode.componentId}
                    </span>
                    <h3 className="mt-1 text-sm font-bold">{selectedNode.label}</h3>
                    <p className="text-slate-500">{selectedNode.sublabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(null)}
                    className="rounded border border-slate-300 px-2 py-0.5 hover:bg-slate-100 dark:border-slate-700"
                  >
                    关闭
                  </button>
                </div>

                {selectedSpec && (
                  <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <p className="text-slate-700 dark:text-slate-200">
                      <strong>几何标识：</strong>
                      {selectedSpec.geometryLabel}
                    </p>
                    <p className="text-slate-700 dark:text-slate-200">
                      {selectedSpec.summaryZh}
                    </p>
                    {selectedSpec.simulationNoteZh && (
                      <p className="rounded bg-amber-50 p-1.5 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                        模拟范围：{selectedSpec.simulationNoteZh}
                      </p>
                    )}
                  </div>
                )}

                {selectedNode.resource && !useTeachingSandbox && (
                  <div className="mt-3 border-t border-slate-200 pt-2 dark:border-slate-800">
                    <ResourceDetailPanel
                      resource={selectedNode.resource}
                      onDeleted={() => setSelectedNodeId(null)}
                    />
                  </div>
                )}
              </div>
            )}

            {!hidePlayer && showGuidedPanel && (
              <TeachingPlayer
                script={activeScript}
                compact
                onRunCommand={handleRunTeachingCommand}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
