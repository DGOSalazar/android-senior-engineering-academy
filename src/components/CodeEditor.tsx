import { useEffect, useRef, useState } from 'react'
import type { OnMount } from '@monaco-editor/react'
import { useStore } from '@/store/useStore'
import type { CompilerMessage } from '@/lib/kotlin'
import { cn } from '@/lib/utils'

type EditorComponent = typeof import('@monaco-editor/react')['default']
type Monaco = typeof import('monaco-editor')

let setupPromise: Promise<{ Editor: EditorComponent; monaco: Monaco }> | null = null
function loadEditor() {
  setupPromise ??= Promise.all([import('@/lib/monacoSetup'), import('@monaco-editor/react')]).then(([s, r]) => ({ Editor: r.default, monaco: s.monaco }))
  return setupPromise
}

export interface CodeEditorProps {
  value: string
  onChange: (v: string) => void
  language?: string
  height?: string | number
  readOnly?: boolean
  markers?: CompilerMessage[]
  onRun?: () => void
  className?: string
}

export function CodeEditor({ value, onChange, language = 'kotlin', height = 420, readOnly, markers, onRun, className }: CodeEditorProps) {
  const theme = useStore((s) => s.theme)
  const [mod, setMod] = useState<{ Editor: EditorComponent; monaco: Monaco } | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null)
  const runRef = useRef(onRun)
  runRef.current = onRun

  useEffect(() => {
    loadEditor().then(setMod).catch((e) => setFailed(String(e)))
  }, [])

  useEffect(() => {
    const ed = editorRef.current
    if (!mod || !ed) return
    const model = ed.getModel()
    if (!model) return
    mod.monaco.editor.setModelMarkers(model, 'kotlinc', (markers ?? []).map((m) => ({
      startLineNumber: m.line, startColumn: m.col, endLineNumber: m.line, endColumn: m.col + 1,
      message: m.message, severity: m.severity === 'error' ? mod.monaco.MarkerSeverity.Error : mod.monaco.MarkerSeverity.Warning,
    })))
  }, [markers, mod])

  if (failed)
    return (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        readOnly={readOnly}
        spellCheck={false}
        className={cn('w-full rounded-lg border border-border bg-code p-3 font-mono text-sm', className)}
        style={{ height }}
        aria-label="Code editor (fallback)"
      />
    )

  if (!mod) return <div className={cn('animate-pulse rounded-lg border border-border bg-code', className)} style={{ height }} aria-label="Loading editor" />

  const { Editor } = mod
  return (
    <div className={cn('overflow-hidden rounded-lg border border-border', className)} style={{ height }}>
      <Editor
        value={value}
        language={language}
        theme={theme === 'dark' ? 'asea-dark' : 'asea-light'}
        onChange={(v) => onChange(v ?? '')}
        onMount={(editor, monaco) => {
          editorRef.current = editor
          editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current?.())
        }}
        options={{
          readOnly,
          fontSize: 13,
          fontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          tabSize: 4,
          automaticLayout: true,
          padding: { top: 10, bottom: 10 },
          renderLineHighlight: 'line',
          smoothScrolling: true,
          wordWrap: 'off',
          fixedOverflowWidgets: true,
        }}
      />
    </div>
  )
}
