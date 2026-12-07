/**
 * Configure @monaco-editor/react to use the locally bundled monaco-editor (no CDN),
 * with only the base editor worker (Kotlin uses a Monarch tokenizer, no language worker).
 */
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import { loader } from '@monaco-editor/react'

;(self as unknown as { MonacoEnvironment: monaco.Environment }).MonacoEnvironment = {
  getWorker: () => new EditorWorker(),
}

monaco.editor.defineTheme('asea-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: 'c792ea' },
    { token: 'string', foreground: 'a5d6a7' },
    { token: 'number', foreground: 'f5b942' },
    { token: 'comment', foreground: '6b7385', fontStyle: 'italic' },
    { token: 'type', foreground: '82aaff' },
    { token: 'annotation', foreground: 'f78c6c' },
  ],
  colors: {
    'editor.background': '#10141c',
    'editor.lineHighlightBackground': '#191f2b',
    'editorLineNumber.foreground': '#4a5366',
    'editorLineNumber.activeForeground': '#8b94a7',
    'editor.selectionBackground': '#7c83ff44',
    'editorCursor.foreground': '#7c83ff',
    'editorIndentGuide.background1': '#1f2634',
    'editorWidget.background': '#191f2b',
    'editorWidget.border': '#2a3241',
  },
})
monaco.editor.defineTheme('asea-light', {
  base: 'vs',
  inherit: true,
  rules: [],
  colors: { 'editor.background': '#f8f9fc', 'editor.lineHighlightBackground': '#eef0f6' },
})

loader.config({ monaco })

export { monaco }
