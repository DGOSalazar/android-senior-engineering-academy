import { CheckCircle2, Clock, XCircle, AlertTriangle } from 'lucide-react'
import type { RunResponse } from '@/lib/kotlin'
import { parseCompilerMessages } from '@/lib/kotlin'
import { Badge } from './ui'
import { cn } from '@/lib/utils'

export function OutputPanel({ result, running, expected, lineOffsetNote }: { result: RunResponse | null; running: boolean; expected?: string; lineOffsetNote?: string }) {
  if (running)
    return (
      <div className="flex items-center gap-2 p-4 text-sm text-muted">
        <span className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent" /> Compiling and running locally…
      </div>
    )
  if (!result) return <p className="p-4 text-sm text-muted">Press <b>Run</b> (Ctrl+Enter) to compile and execute with your local Kotlin toolchain.</p>

  const diags = result.phase === 'compile' ? parseCompilerMessages(result.stderr) : []
  const matches = expected !== undefined && result.phase === 'run' ? normalize(result.stdout) === normalize(expected) : undefined

  return (
    <div className="space-y-3 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        {result.phase === 'compile' && <Badge tone="error"><XCircle size={10} /> Compilation failed</Badge>}
        {result.phase === 'run' && result.ok && <Badge tone="success"><CheckCircle2 size={10} /> Exit 0</Badge>}
        {result.phase === 'run' && !result.ok && <Badge tone="error"><XCircle size={10} /> {result.timedOut ? 'Timed out' : `Exit ${result.exitCode}`}</Badge>}
        {(result.phase === 'unavailable' || result.phase === 'invalid' || result.phase === 'network') && <Badge tone="warning"><AlertTriangle size={10} /> Not executed</Badge>}
        {result.compileMs !== undefined && <Badge tone="muted"><Clock size={10} /> compile {(result.compileMs / 1000).toFixed(1)}s</Badge>}
        {result.runMs !== undefined && <Badge tone="muted"><Clock size={10} /> run {result.runMs}ms</Badge>}
        {matches !== undefined && (matches ? <Badge tone="success">Output matches expected</Badge> : <Badge tone="warning">Output differs from expected</Badge>)}
      </div>
      {diags.length > 0 && (
        <div className="space-y-1">
          {lineOffsetNote && <p className="text-xs text-muted">{lineOffsetNote}</p>}
          {diags.map((d, i) => (
            <div key={i} className={cn('rounded-md border px-2.5 py-1.5 font-mono text-xs', d.severity === 'error' ? 'border-error/40 bg-error/8 text-error' : 'border-warning/40 bg-warning/8 text-warning')}>
              line {d.line}:{d.col} — {d.message}
            </div>
          ))}
        </div>
      )}
      {result.stdout && <Block label="stdout">{result.stdout}</Block>}
      {result.stderr && !(diags.length && result.phase === 'compile') && <Block label="stderr" tone="error">{result.stderr}</Block>}
      {!result.stdout && !result.stderr && result.phase === 'run' && <p className="text-xs text-muted">(no output)</p>}
      {expected !== undefined && matches === false && <Block label="expected stdout" tone="muted">{expected}</Block>}
    </div>
  )
}

function Block({ label, children, tone }: { label: string; children: string; tone?: 'error' | 'muted' }) {
  return (
    <div>
      <div className="mb-1 text-[10px] uppercase tracking-wide text-muted">{label}</div>
      <pre className={cn('max-h-80 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-code p-2.5 font-mono text-xs', tone === 'error' && 'text-error', tone === 'muted' && 'text-muted')}>{children}</pre>
    </div>
  )
}

function normalize(s: string) {
  return s.replace(/\r\n/g, '\n').trim().split('\n').map((l) => l.trimEnd()).join('\n')
}
