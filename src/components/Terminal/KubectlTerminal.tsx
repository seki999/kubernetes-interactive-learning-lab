import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import { runKubectlCommand } from '@/terminal/commands/runKubectlCommand'
import { getCompletions } from '@/terminal/autocomplete/getCompletions'
import { useTerminalHistoryStore } from '@/stores/useTerminalHistoryStore'

const PROMPT = '$ '

const WELCOME_LINES = [
  '欢迎使用 Kubernetes 中文交互学习实验室 —— 模拟 kubectl 终端',
  '本终端不会执行真实系统命令，所有 kubectl 命令都在浏览器本地模拟执行。',
  '输入 help 查看已支持的命令，输入 clear 清屏，↑/↓ 切换历史命令，Tab 补全。',
  '',
]

export interface ExecutedTerminalCommand {
  command: string
  lines: string[]
  isError: boolean
}

export interface KubectlTerminalHandle {
  /** Types a command character-by-character into xterm.js and executes it via the real simulator. */
  typeAndRun: (command: string, instant?: boolean) => void
}

interface KubectlTerminalProps {
  onCommandExecuted?: (event: ExecutedTerminalCommand) => void
}

export const KubectlTerminal = forwardRef<KubectlTerminalHandle, KubectlTerminalProps>(
  function KubectlTerminal({ onCommandExecuted }, ref) {
    const containerRef = useRef<HTMLDivElement>(null)
    const onExecutedRef = useRef(onCommandExecuted)
    const runnerRef = useRef<((command: string, instant?: boolean) => void) | null>(null)

    useEffect(() => {
      onExecutedRef.current = onCommandExecuted
    }, [onCommandExecuted])

    useImperativeHandle(
      ref,
      () => ({
        typeAndRun: (command: string, instant = false) => {
          runnerRef.current?.(command, instant)
        },
      }),
      []
    )

    useEffect(() => {
      const container = containerRef.current
      if (!container) return

      const term = new Terminal({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: 'Menlo, Consolas, "Courier New", monospace',
        theme: {
          background: '#0f172a',
          foreground: '#e2e8f0',
          cursor: '#38bdf8',
        },
        convertEol: true,
      })
      const fitAddon = new FitAddon()
      term.loadAddon(fitAddon)
      term.open(container)
      fitAddon.fit()

      let buffer = ''
      let historyIndex = useTerminalHistoryStore.getState().history.length
      let typingTimer: number | null = null

      const writePrompt = () => term.write(`\r\n${PROMPT}`)

      WELCOME_LINES.forEach((line) => term.writeln(line))
      term.write(PROMPT)

      const rewriteLine = (next: string) => {
        term.write('\x1b[2K\r' + PROMPT + next)
        buffer = next
      }

      const executeCurrentLine = () => {
        const command = buffer.trim()
        term.write('\r\n')

        if (command === 'clear') {
          term.clear()
        } else if (command === 'help') {
          term.writeln('本终端支持的 kubectl 子命令：')
          term.writeln(
            '  get, describe, create, apply, delete, expose, scale, set image, logs, top,'
          )
          term.writeln(
            '  cordon, uncordon, drain, taint, label, annotate, config, api-resources, explain,'
          )
          term.writeln('  version, cluster-info, rollout status/history/undo/restart')
          term.writeln(
            '尚未实现（会给出中文说明，不会假装支持）：exec、edit（引导去 YAML 编辑器）、'
          )
          term.writeln('  auth（未实现 RBAC）、')
          term.writeln('  diff（引导去 YAML 编辑器的应用前差异预览）')
        } else if (command) {
          const result = runKubectlCommand(command)
          result.lines.forEach((line) => term.writeln(line))
          useTerminalHistoryStore.getState().pushCommand(command)
          onExecutedRef.current?.({
            command,
            lines: result.lines,
            isError: Boolean(result.isError),
          })
        }

        historyIndex = useTerminalHistoryStore.getState().history.length
        buffer = ''
        writePrompt()
      }

      runnerRef.current = (command: string, instant = false) => {
        if (typingTimer !== null) {
          window.clearInterval(typingTimer)
          typingTimer = null
        }
        const clean = command.trim()
        if (!clean) return
        if (instant) {
          rewriteLine(clean)
          executeCurrentLine()
          return
        }
        rewriteLine('')
        let idx = 0
        typingTimer = window.setInterval(() => {
          idx += 1
          rewriteLine(clean.slice(0, idx))
          if (idx >= clean.length) {
            if (typingTimer !== null) {
              window.clearInterval(typingTimer)
              typingTimer = null
            }
            executeCurrentLine()
          }
        }, 28)
      }

      const disposable = term.onData((data) => {
        if (typingTimer !== null) {
          window.clearInterval(typingTimer)
          typingTimer = null
        }
        switch (data) {
          case '\r':
            executeCurrentLine()
            break
          case '\x7f':
            if (buffer.length > 0) {
              buffer = buffer.slice(0, -1)
              term.write('\b \b')
            }
            break
          case '\x03':
            term.write('^C')
            buffer = ''
            writePrompt()
            break
          case '\t': {
            const completions = getCompletions(buffer)
            if (completions.length === 1) {
              const tokens = buffer.split(' ')
              tokens[tokens.length - 1] = completions[0]
              rewriteLine(tokens.join(' '))
            } else if (completions.length > 1) {
              term.writeln('')
              term.writeln(completions.join('   '))
              term.write(PROMPT + buffer)
            }
            break
          }
          case '\x1b[A': {
            const history = useTerminalHistoryStore.getState().history
            if (historyIndex > 0) {
              historyIndex -= 1
              rewriteLine(history[historyIndex] ?? '')
            }
            break
          }
          case '\x1b[B': {
            const history = useTerminalHistoryStore.getState().history
            if (historyIndex < history.length - 1) {
              historyIndex += 1
              rewriteLine(history[historyIndex] ?? '')
            } else {
              historyIndex = history.length
              rewriteLine('')
            }
            break
          }
          case '\x1b[D':
          case '\x1b[C':
            break
          default:
            if (data >= ' ' || data === '\t') {
              buffer += data
              term.write(data)
            }
        }
      })

      const resizeObserver =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(() => fitAddon.fit())
          : undefined
      resizeObserver?.observe(container)

      return () => {
        if (typingTimer !== null) window.clearInterval(typingTimer)
        runnerRef.current = null
        disposable.dispose()
        resizeObserver?.disconnect()
        term.dispose()
      }
    }, [])

    return (
      <div
        ref={containerRef}
        className="h-full w-full overflow-hidden rounded-md bg-slate-900 p-2"
      />
    )
  }
)
