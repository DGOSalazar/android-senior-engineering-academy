import { useState } from 'react'
import { Highlight, themes } from 'prism-react-renderer'
import { Check, Copy, Play, TerminalSquare } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'
import { Badge } from './ui'

export interface CodeBlockProps {
  code: string
  language?: string
  title?: string
  runnable?: boolean | 'coroutines'
  note?: string
  className?: string
  /** Show the "Open in playground" action (on by default for Kotlin). */
  playground?: boolean
  maxHeight?: number
}

export function CodeBlock({ code, language = 'kotlin', title, runnable, note, className, playground, maxHeight }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)
  const theme = useStore((s) => s.theme)
  const navigate = useNavigate()
  const lang = language === 'groovy' || language === 'ruby' ? 'clike' : language === 'text' ? 'markup' : language
  const showPlayground = playground ?? language === 'kotlin'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* clipboard unavailable */ }
  }

  return (
    <div className={cn('overflow-hidden rounded-lg border border-border bg-code', className)}>
      <div className="flex items-center justify-between gap-2 border-b border-border bg-card-2/60 px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
          <TerminalSquare size={13} />
          <span className="truncate font-medium text-fg/90">{title ?? language}</span>
          {runnable === true && <Badge tone="success">runnable</Badge>}
          {runnable === 'coroutines' && <Badge tone="primary">runnable · coroutines</Badge>}
          {runnable === false && language === 'kotlin' && <Badge tone="muted">Android-only · illustrative</Badge>}
        </div>
        <div className="flex items-center gap-1">
          {showPlayground && (
            <button
              onClick={() => navigate('/playground', { state: { code, title: title ?? 'From lesson' } })}
              className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] text-muted hover:bg-card hover:text-fg cursor-pointer"
              title="Open in playground"
            >
              <Play size={12} /> Playground
            </button>
          )}
          <button onClick={copy} className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] text-muted hover:bg-card hover:text-fg cursor-pointer" title="Copy code" aria-label="Copy code">
            {copied ? <Check size={12} className="text-success" /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <Highlight code={code.trimEnd()} language={lang} theme={theme === 'dark' ? themes.vsDark : themes.vsLight}>
        {({ tokens, getLineProps, getTokenProps }) => (
          <pre className="overflow-auto p-3 font-mono text-[12.5px] leading-relaxed" style={{ background: 'transparent', maxHeight }}>
            {tokens.map((line, i) => (
              <div key={i} {...getLineProps({ line })} className="table-row">
                <span className="table-cell select-none pr-4 text-right text-muted/50">{i + 1}</span>
                <span className="table-cell whitespace-pre">{line.map((token, k) => <span key={k} {...getTokenProps({ token })} />)}</span>
              </div>
            ))}
          </pre>
        )}
      </Highlight>
      {note && <div className="border-t border-border px-3 py-2 text-xs text-muted">{note}</div>}
    </div>
  )
}
