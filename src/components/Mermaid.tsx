import { useEffect, useId, useRef, useState } from 'react'
import { AlertTriangle, Maximize2 } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent } from './ui'

let mermaidPromise: Promise<typeof import('mermaid')['default']> | null = null
let initializedTheme: string | null = null

async function getMermaid(theme: 'dark' | 'light') {
  mermaidPromise ??= import('mermaid').then((m) => m.default)
  const mermaid = await mermaidPromise
  if (initializedTheme !== theme) {
    const dark = theme === 'dark'
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
      themeVariables: dark
        ? { background: '#191f2b', primaryColor: '#232a3b', primaryBorderColor: '#7c83ff', primaryTextColor: '#e6e9f0', lineColor: '#8b94a7', secondaryColor: '#1f2634', tertiaryColor: '#121620', textColor: '#e6e9f0', clusterBkg: '#121620', clusterBorder: '#2a3241', noteBkgColor: '#2a3241', noteTextColor: '#e6e9f0', actorBkg: '#232a3b', actorTextColor: '#e6e9f0', signalColor: '#c9cfdb', signalTextColor: '#e6e9f0', labelBoxBkgColor: '#232a3b', edgeLabelBackground: '#191f2b' }
        : { background: '#ffffff', primaryColor: '#eef0ff', primaryBorderColor: '#5b62ea', primaryTextColor: '#151923', lineColor: '#5b6475', secondaryColor: '#f3f4f8', tertiaryColor: '#ffffff', textColor: '#151923', edgeLabelBackground: '#ffffff' },
    })
    initializedTheme = theme
  }
  return mermaid
}

let counter = 0

/** Renders a Mermaid diagram. Errors are shown (with the parser message) rather than hidden. */
export function Mermaid({ chart, className, onError, expandable = true }: { chart: string; className?: string; onError?: (msg: string | null) => void; expandable?: boolean }) {
  const theme = useStore((s) => s.theme)
  const [svg, setSvg] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const base = useId().replace(/[^a-zA-Z0-9]/g, '')
  const latest = useRef(0)

  useEffect(() => {
    const ticket = ++latest.current
    let cancelled = false
    ;(async () => {
      try {
        const mermaid = await getMermaid(theme)
        await mermaid.parse(chart)
        const { svg } = await mermaid.render(`m${base}${++counter}`, chart)
        if (!cancelled && ticket === latest.current) { setSvg(svg); setError(null); onError?.(null) }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e)
        if (!cancelled && ticket === latest.current) { setError(msg); onError?.(msg) }
        document.querySelectorAll(`[id^="dm${base}"]`).forEach((n) => n.remove())
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, theme, base])

  if (error && !svg)
    return (
      <div className={cn('flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-warning', className)}>
        <AlertTriangle size={14} className="mt-0.5 shrink-0" />
        <pre className="whitespace-pre-wrap font-mono">Diagram error: {error}</pre>
      </div>
    )

  return (
    <>
      <div className={cn('group relative overflow-x-auto rounded-lg border border-border bg-card p-4', className)}>
        {!svg && <div className="h-40 animate-pulse rounded bg-card-2" aria-label="Rendering diagram" />}
        {svg && <div className="mermaid-host flex justify-center" dangerouslySetInnerHTML={{ __html: svg }} />}
        {error && svg && <p className="mt-2 text-xs text-warning">Showing last valid render — current source has an error: {error}</p>}
        {expandable && svg && (
          <button onClick={() => setOpen(true)} className="absolute right-2 top-2 rounded-md border border-border bg-card-2 p-1.5 text-muted opacity-0 transition-opacity hover:text-fg group-hover:opacity-100 focus:opacity-100 cursor-pointer" aria-label="Expand diagram">
            <Maximize2 size={13} />
          </button>
        )}
      </div>
      {expandable && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent title="Diagram" wide className="max-w-6xl">
            <div className="mermaid-host overflow-auto [&_svg]:min-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
