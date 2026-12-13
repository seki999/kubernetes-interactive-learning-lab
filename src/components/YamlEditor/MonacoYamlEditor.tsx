import { useEffect, useRef } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import type { editor } from 'monaco-editor'
import { useThemeStore } from '@/stores/useThemeStore'
// 只有真正进入 YAML 实验室页面时才会加载到这个组件，
// 于是 monaco-editor（体积较大）也会跟着被打进按需加载的 chunk，不影响首屏。
import '@/editor/monacoSetup'

interface MonacoYamlEditorProps {
  value: string
  onChange: (value: string) => void
  highlightLines?: [number, number] | null
}

/** Monaco YAML 编辑器封装：支持全局主题切换、以及与双人语音教学联动的实时行高亮。 */
export function MonacoYamlEditor({
  value,
  onChange,
  highlightLines = null,
}: MonacoYamlEditorProps) {
  const theme = useThemeStore((state) => state.theme)
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const decorationIdsRef = useRef<string[]>([])

  const handleMount: OnMount = (editorInstance) => {
    editorRef.current = editorInstance
  }

  useEffect(() => {
    const instance = editorRef.current
    if (!instance) return
    const model = instance.getModel()
    if (!model) return

    if (!highlightLines) {
      decorationIdsRef.current = instance.deltaDecorations(decorationIdsRef.current, [])
      return
    }

    const maxLine = Math.max(1, model.getLineCount())
    const startLine = Math.max(1, Math.min(highlightLines[0], maxLine))
    const endLine = Math.max(startLine, Math.min(highlightLines[1], maxLine))

    decorationIdsRef.current = instance.deltaDecorations(decorationIdsRef.current, [
      {
        range: {
          startLineNumber: startLine,
          startColumn: 1,
          endLineNumber: endLine,
          endColumn: 1,
        },
        options: {
          isWholeLine: true,
          className: 'k8s-yaml-highlight-line',
        },
      },
    ])
    instance.revealLineInCenter(startLine)
  }, [highlightLines, value])

  return (
    <Editor
      height="100%"
      language="yaml"
      theme={theme === 'dark' ? 'vs-dark' : 'light'}
      value={value}
      onMount={handleMount}
      onChange={(next) => onChange(next ?? '')}
      options={{
        minimap: { enabled: false },
        fontSize: 13,
        automaticLayout: true,
        tabSize: 2,
        scrollBeyondLastLine: false,
      }}
    />
  )
}
