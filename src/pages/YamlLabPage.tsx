import { useEffect, useMemo, useState } from 'react'
import { useYamlEditorStore, DEFAULT_YAML_EXAMPLE } from '@/stores/useYamlEditorStore'
import { parseYamlDocuments } from '@/simulation/yaml/parser/parseYamlDocuments'
import { applyYaml, deleteYaml } from '@/simulation/yaml/apply/applyYamlDocuments'
import {
  buildYamlDiffPreview,
  type YamlDiffPreview,
} from '@/simulation/yaml/diff/buildYamlDiff'
import { MonacoYamlEditor } from '@/components/YamlEditor/MonacoYamlEditor'
import { ClusterExperienceControls } from '@/components/ClusterExperienceControls'
import { TeachingPlayer } from '@/components/Teaching/TeachingPlayer'
import { Cluster3DView } from '@/components/Cluster3D/Cluster3DView'
import { ResizableSplitPane } from '@/components/Layout/ResizableSplitPane'
import {
  YAML_RESOURCE_GUIDES,
  YAML_RESOURCE_SCRIPTS,
} from '@/data/teaching/yamlResourceScripts'
import { useEtcdStore } from '@/kubernetes/api-server/store'
import { progressEngine, useTeachingStore } from '@/teaching'

type YamlDrillMode = 'walkthrough' | 'fill-blank' | 'bug-fix' | 'from-scratch'

function downloadYaml(content: string): void {
  const blob = new Blob([content], { type: 'text/yaml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'k8s-lab-export.yaml'
  link.click()
  URL.revokeObjectURL(url)
}

export function YamlLabPage() {
  const content = useYamlEditorStore((state) => state.content)
  const setContent = useYamlEditorStore((state) => state.setContent)
  const teachingYamlLines = useTeachingStore((state) => state.highlights.yamlLines)
  const teachingComponents = useTeachingStore((state) => state.highlights.components)

  const [selectedGuideId, setSelectedGuideId] = useState<string>('yaml-complete-cluster')
  const [drillMode, setDrillMode] = useState<YamlDrillMode>('walkthrough')
  const [manualHighlightLines, setManualHighlightLines] = useState<
    [number, number] | null
  >(null)
  const [diffPreview, setDiffPreview] = useState<YamlDiffPreview | null>(null)
  const [actionLog, setActionLog] = useState<string[]>([])
  const [drillStatusMessage, setDrillStatusMessage] = useState<string | null>(null)
  const [showMini3D, setShowMini3D] = useState(true)

  useEffect(() => {
    progressEngine.recordSession({
      route: '/yaml-lab',
      title: 'YAML 实验室 · 逐行精讲与演练',
    })
  }, [])

  const activeGuide = useMemo(
    () =>
      YAML_RESOURCE_GUIDES.find((g) => g.id === selectedGuideId) ??
      YAML_RESOURCE_GUIDES[0],
    [selectedGuideId]
  )
  const activeScript = YAML_RESOURCE_SCRIPTS[activeGuide.id]

  // 实时校验：内容每次变化都重新解析，展示中文错误信息。
  const parseResult = useMemo(() => parseYamlDocuments(content), [content])

  const hasPlaceholders = content.includes('___')
  const hasBlockingErrors =
    hasPlaceholders || parseResult.documents.some((doc) => doc.errors.length > 0)

  const effectiveHighlightLines = manualHighlightLines ?? teachingYamlLines

  const loadTemplateForMode = (guideId: string, mode: YamlDrillMode) => {
    const guide =
      YAML_RESOURCE_GUIDES.find((g) => g.id === guideId) ?? YAML_RESOURCE_GUIDES[0]
    setSelectedGuideId(guide.id)
    setDrillMode(mode)
    setDiffPreview(null)
    setDrillStatusMessage(null)
    setManualHighlightLines(null)

    if (mode === 'walkthrough') {
      setContent(guide.yaml)
    } else if (mode === 'fill-blank') {
      setContent(guide.fillInBlankYaml)
    } else if (mode === 'bug-fix') {
      setContent(guide.buggyYaml)
    } else if (mode === 'from-scratch') {
      setContent(
        `# 从零编写练习：${guide.fromScratchPromptZh}\napiVersion: \nkind: ${guide.kind === 'CompleteCluster' ? 'Deployment' : guide.kind}\nmetadata:\n  name: \n`
      )
    }
  }

  const handleApply = () => {
    const result = applyYaml(content)
    setDiffPreview(null)
    if (result.syntaxError) {
      setActionLog([`应用失败：${result.syntaxError}`])
      return
    }
    setActionLog([
      ...result.appliedNames.map((name) => `已应用：${name}`),
      ...result.errors.map((error) => `失败：${error}`),
    ])

    const resources = Object.values(useEtcdStore.getState().resources)
    if (result.errors.length === 0 && result.appliedNames.length > 0) {
      progressEngine.completeDailyTask('yaml-apply')
      if (drillMode === 'from-scratch') {
        const verified = activeGuide.verifyApplied(resources)
        setDrillStatusMessage(
          verified
            ? '✓ 从零编写练习验证通过！目标资源已在虚拟集群中真实生效。'
            : '已成功应用，但尚未完全满足本练习的目标名称或状态要求，请对照上方提示检查。'
        )
      } else if (drillMode === 'fill-blank') {
        setDrillStatusMessage('✓ YAML 填空练习通过校验并成功应用到虚拟集群！')
      } else if (drillMode === 'bug-fix') {
        setDrillStatusMessage('✓ YAML 错误已修复并通过虚拟 API Server 校验与应用！')
      }
    }
  }

  const handleDelete = () => {
    const result = deleteYaml(content)
    if (result.syntaxError) {
      setActionLog([`删除失败：${result.syntaxError}`])
      return
    }
    setActionLog([
      ...result.deletedNames.map((name) => `已删除：${name}`),
      ...result.errors.map((error) => `失败：${error}`),
    ])
  }

  const handlePreviewDiff = () => {
    setDiffPreview(buildYamlDiffPreview(content))
  }

  const handleReset = () => {
    setContent(DEFAULT_YAML_EXAMPLE)
    setSelectedGuideId('yaml-complete-cluster')
    setDrillMode('walkthrough')
    setDiffPreview(null)
    setActionLog([])
    setDrillStatusMessage(null)
    setManualHighlightLines(null)
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">YAML 实验室 · 逐行双人精讲</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            覆盖全部 17 种 Kubernetes 资源模板 + 完整多文档清单，支持语音逐行高亮、3D
            架构联动、填空/排错/从零编写练习与真实 Diff 应用。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handlePreviewDiff}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            预览变更
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={hasBlockingErrors || parseResult.documents.length === 0}
            className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            应用配置
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
          >
            删除资源
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            重置配置
          </button>
          <button
            type="button"
            onClick={() => downloadYaml(content)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            导出 YAML
          </button>
        </div>
      </div>

      <ClusterExperienceControls />

      {/* Template Selector & Practice Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5">
            <span className="font-semibold">资源模板：</span>
            <select
              aria-label="选择 YAML 资源模板"
              value={selectedGuideId}
              onChange={(e) => loadTemplateForMode(e.target.value, drillMode)}
              className="rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
            >
              {YAML_RESOURCE_GUIDES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.kind} — {g.title}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap gap-1">
            {(
              [
                ['walkthrough', '自动逐行讲解'],
                ['fill-blank', 'YAML 填空练习'],
                ['bug-fix', '错误修复练习'],
                ['from-scratch', '从零编写练习'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => loadTemplateForMode(selectedGuideId, m)}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  drillMode === m
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowMini3D((v) => !v)}
          className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          {showMini3D ? '隐藏 3D 联动' : '显示 3D 联动'}
        </button>
      </div>

      {/* Mode Banner for Fill-Blank / Bug-Fix / From-Scratch */}
      {drillMode !== 'walkthrough' && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs dark:border-indigo-900 dark:bg-indigo-950/30">
          {drillMode === 'fill-blank' && (
            <>
              <p className="font-bold text-indigo-800 dark:text-indigo-200">
                YAML 填空练习（请替换所有 ___ 占位符，然后点击“应用配置”）
              </p>
              <ul className="mt-1 list-disc pl-4 text-slate-700 dark:text-slate-300">
                {activeGuide.fillInBlankHintsZh.map((hint, idx) => (
                  <li key={idx}>{hint}</li>
                ))}
              </ul>
            </>
          )}
          {drillMode === 'bug-fix' && (
            <>
              <p className="font-bold text-amber-800 dark:text-amber-200">
                YAML 错误修复练习（定位并修复配置错误，使校验通过并应用生效）
              </p>
              <p className="mt-1 text-slate-700 dark:text-slate-300">
                错误诊断提示：{activeGuide.bugDescriptionZh}
              </p>
            </>
          )}
          {drillMode === 'from-scratch' && (
            <>
              <p className="font-bold text-emerald-800 dark:text-emerald-200">
                从零编写 YAML 练习
              </p>
              <p className="mt-1 text-slate-700 dark:text-slate-300">
                任务目标：{activeGuide.fromScratchPromptZh}
              </p>
            </>
          )}
          {drillStatusMessage && (
            <p className="mt-2 font-semibold text-emerald-700 dark:text-emerald-300">
              {drillStatusMessage}
            </p>
          )}
        </div>
      )}

      {/* Top Resizable Split Workspace (~65%): Monaco Editor Left + Draggable 2x-Wide Podcast/Inspector Right */}
      <ResizableSplitPane
        storageKey="k8s-lab-split-yaml-podcast-v1"
        defaultRightPercent={48}
        minRightPercent={24}
        maxRightPercent={75}
        className="min-h-[220px] flex-1 overflow-hidden"
        leftClassName="flex min-h-0 flex-col gap-2"
        rightClassName="flex min-h-0 flex-col gap-3 overflow-auto pr-1"
        left={
          <div className="min-h-0 flex-1 overflow-hidden rounded-md border border-slate-200 dark:border-slate-800">
            <MonacoYamlEditor
              value={content}
              onChange={setContent}
              highlightLines={effectiveHighlightLines}
            />
          </div>
        }
        right={
          <>
            <TeachingPlayer
              script={activeScript}
              compact
              onStepChange={(step) => {
                if (step.yamlLines) {
                  setManualHighlightLines(step.yamlLines)
                }
              }}
            />

            {/* Field-by-field detailed reference cards */}
            <section className="rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-bold">逐字段精讲（点击高亮编辑器对应行）</h2>
              <div className="mt-2 space-y-2">
                {activeGuide.fields.map((f) => (
                  <button
                    key={f.field}
                    type="button"
                    onClick={() => setManualHighlightLines(f.lines)}
                    className="w-full rounded-md border border-slate-200 p-2 text-left hover:border-sky-400 hover:bg-sky-50/40 dark:border-slate-800 dark:hover:border-sky-700 dark:hover:bg-sky-950/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-sky-700 dark:text-sky-300">
                        {f.field}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-slate-800">
                        L{f.lines[0]}–{f.lines[1]} · {f.required ? '必填' : '选填'}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700 dark:text-slate-200">
                      {f.meaningZh}
                    </p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      可选值：{f.allowedValuesZh} ｜ 默认：{f.defaultBehaviorZh}
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                      关联资源：{f.relatedResources.join(' / ')} ｜ 影响：
                      {f.runtimeImpactZh}
                    </p>
                    <p className="mt-0.5 text-red-600 dark:text-red-400">
                      常见错误：{f.commonMistakeZh}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {/* Existing real-time validation panel */}
            <section className="rounded-md border border-slate-200 p-3 text-sm dark:border-slate-800">
              <h2 className="font-semibold">校验结果</h2>
              {hasPlaceholders && (
                <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                  检测到尚未填写的 ___ 占位符，请补全后再应用。
                </p>
              )}
              {parseResult.syntaxError ? (
                <p className="mt-1 text-red-600 dark:text-red-400">
                  {parseResult.syntaxError}
                </p>
              ) : parseResult.documents.length === 0 ? (
                <p className="mt-1 text-slate-500 dark:text-slate-400">内容为空</p>
              ) : (
                <ul className="mt-1 space-y-1 text-xs">
                  {parseResult.documents.map((doc, index) => (
                    <li key={index}>
                      <span className="font-medium">
                        文档 {index + 1}（{doc.resource?.kind ?? '未知'}
                        {doc.resource?.metadata.name
                          ? `/${doc.resource.metadata.name}`
                          : ''}
                        ）：
                      </span>
                      {doc.errors.length === 0 ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {' '}
                          通过
                        </span>
                      ) : (
                        <ul className="ml-4 list-disc text-red-600 dark:text-red-400">
                          {doc.errors.map((error, errorIndex) => (
                            <li key={errorIndex}>{error}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {diffPreview && (
              <section className="rounded-md border border-slate-200 p-3 text-sm dark:border-slate-800">
                <h2 className="font-semibold">变更预览</h2>
                {diffPreview.syntaxError && (
                  <p className="text-red-600 dark:text-red-400">
                    {diffPreview.syntaxError}
                  </p>
                )}
                {diffPreview.summaries.map((summary, index) => (
                  <div
                    key={index}
                    className="mt-2 border-t border-slate-100 pt-2 first:border-t-0 first:pt-0 dark:border-slate-800"
                  >
                    <p className="font-medium">
                      {summary.kind}/{summary.name}：
                      {summary.changeType === 'create' && '新建'}
                      {summary.changeType === 'update' && '修改'}
                      {summary.changeType === 'no-change' && '无变化'}
                    </p>
                    {summary.entries.length > 0 && (
                      <ul className="ml-4 list-disc text-xs text-slate-600 dark:text-slate-300">
                        {summary.entries.map((entry, entryIndex) => (
                          <li key={entryIndex}>
                            {entry.path}：{JSON.stringify(entry.oldValue)} →{' '}
                            {JSON.stringify(entry.newValue)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={hasBlockingErrors}
                  className="mt-3 w-full rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  确认应用
                </button>
              </section>
            )}

            {actionLog.length > 0 && (
              <section className="rounded-md border border-slate-200 p-3 text-sm dark:border-slate-800">
                <h2 className="font-semibold">操作结果</h2>
                <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {actionLog.map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              </section>
            )}
          </>
        }
      />

      {/* Bottom Full-Width 3D Architecture Dock (fills bottom 35% of viewport height, 100% width) */}
      {showMini3D && (
        <div className="h-[35%] min-h-[220px] w-full shrink-0">
          <Cluster3DView
            compact
            hidePlayer
            externalHighlights={teachingComponents}
            heightClassName="h-full"
          />
        </div>
      )}
    </div>
  )
}
