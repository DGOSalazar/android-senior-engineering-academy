import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, Eye, Link2, Plus, Save, Square, Database, Circle } from 'lucide-react'
import { designScenarios } from '@/content'
import { useStore, type DesignWorkspace } from '@/store/useStore'
import { Badge, Button, Card, CardHeader, Dialog, DialogContent, Input, Select, Textarea } from '@/components/ui'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { Mermaid } from '@/components/Mermaid'
import { NotFound } from '@/components/NotFound'
import { NOTE_SECTIONS } from './designShared'

type Shape = 'box' | 'db' | 'round'
const SHAPES: Record<Shape, (l: string) => string> = { box: (l) => `[${l}]`, db: (l) => `[(${l})]`, round: (l) => `(${l})` }

const TEMPLATES: Record<string, string> = {
  'Layered app': `flowchart TB
  subgraph UI
    S[Screen] --> VM[ViewModel]
  end
  subgraph Domain
    UC[Use case]
  end
  subgraph Data
    R[Repository] --> L[(Room)]
    R --> N[Retrofit]
  end
  VM --> UC --> R`,
  'Multi-module': `flowchart TB
  APP[:app] --> F1[:feature:home] & F2[:feature:profile]
  F1 & F2 --> D[:core:domain]
  F1 & F2 --> UI[:core:ui]
  D --> DATA[:core:data] --> NET[:core:network] & DB[:core:database]`,
  'Sequence (sync)': `sequenceDiagram
  participant UI
  participant Repo
  participant DB
  participant API
  UI->>Repo: observe()
  Repo->>DB: query flow
  DB-->>UI: cached rows
  Repo->>API: refresh
  API-->>Repo: fresh data
  Repo->>DB: upsert
  DB-->>UI: updated rows`,
}

export default function DesignWorkspacePage() {
  const { id = '' } = useParams()
  const stored = useStore((s) => s.designs[id])
  const { saveDesign, visit } = useStore.getState()
  const [draft, setDraft] = useState<DesignWorkspace | null>(stored ?? null)
  const [preview, setPreview] = useState(stored?.mermaid ?? '')
  const [diagramError, setDiagramError] = useState<string | null>(null)
  const [saved, setSaved] = useState(true)
  const [showRef, setShowRef] = useState(false)
  const [nodeLabel, setNodeLabel] = useState('')
  const [shape, setShape] = useState<Shape>('box')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [edgeLabel, setEdgeLabel] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const scenario = draft?.scenarioId ? designScenarios.find((s) => s.id === draft.scenarioId) : undefined

  useEffect(() => { if (stored && !draft) { setDraft(stored); setPreview(stored.mermaid) } }, [stored, draft])
  useEffect(() => { if (stored) visit(`workspace:${id}`, `Workspace: ${stored.title}`, `/design-lab/workspace/${id}`) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced auto-save + diagram preview.
  const change = (patch: Partial<DesignWorkspace>) => {
    if (!draft) return
    const next = { ...draft, ...patch }
    setDraft(next)
    setSaved(false)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setPreview(next.mermaid)
      saveDesign({ id: next.id, title: next.title, scenarioId: next.scenarioId, mermaid: next.mermaid, notes: next.notes })
      setSaved(true)
    }, 600)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const nodeIds = useMemo(() => {
    const ids = new Set<string>()
    for (const m of (draft?.mermaid ?? '').matchAll(/(?:^|[\s>&-])([A-Za-z_][\w]*)\s*[[({]/gm)) ids.add(m[1])
    return [...ids]
  }, [draft?.mermaid])

  if (!stored && !draft) return <NotFound what="Workspace" />
  if (!draft) return null

  const isFlowchart = /^\s*(flowchart|graph)\b/.test(draft.mermaid)
  const addNode = () => {
    const label = nodeLabel.trim()
    if (!label) return
    let base = label.replace(/[^A-Za-z0-9]/g, '').slice(0, 12) || 'N'
    if (/^\d/.test(base)) base = `N${base}`
    let nid = base
    let i = 2
    while (nodeIds.includes(nid)) nid = `${base}${i++}`
    change({ mermaid: `${draft.mermaid.trimEnd()}\n  ${nid}${SHAPES[shape](label.replace(/[[\]()"]/g, ''))}` })
    setNodeLabel('')
  }
  const addEdge = () => {
    if (!from || !to) return
    const lbl = edgeLabel.trim().replace(/[|"]/g, '')
    change({ mermaid: `${draft.mermaid.trimEnd()}\n  ${from} -->${lbl ? `|${lbl}|` : ''} ${to}` })
    setEdgeLabel('')
  }

  return (
    <div className="space-y-4">
      <Breadcrumbs items={[{ label: 'System Design Lab', to: '/design-lab' }, ...(scenario ? [{ label: scenario.title, to: `/design-lab/${scenario.id}` }] : []), { label: 'Workspace' }]} />
      <div className="flex flex-wrap items-center gap-3">
        <Input value={draft.title} onChange={(e) => change({ title: e.target.value })} className="h-10 max-w-md text-base font-semibold" aria-label="Workspace title" />
        <Badge tone={saved ? 'success' : 'muted'}>{saved ? <><Check size={10} /> Saved</> : <><Save size={10} /> Saving…</>}</Badge>
        {scenario && <Button size="sm" onClick={() => setShowRef(true)}><Eye size={13} /> Compare with reference design</Button>}
        <Select label="Template" value="" onChange={(v) => v && change({ mermaid: TEMPLATES[v] })} options={[{ value: '', label: 'Insert template…' }, ...Object.keys(TEMPLATES).map((k) => ({ value: k, label: k }))]} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader title="Diagram source (Mermaid)" subtitle={<>Flowchart and sequence syntax supported — <a className="underline" href="https://mermaid.js.org/syntax/flowchart.html" target="_blank" rel="noreferrer">syntax reference</a></>} />
          <div className="space-y-3 px-5 pb-5">
            <Textarea value={draft.mermaid} onChange={(e) => change({ mermaid: e.target.value })} rows={16} spellCheck={false} className="font-mono text-xs leading-relaxed" aria-label="Mermaid source" />
            {isFlowchart ? (
              <div className="space-y-2 rounded-lg border border-border p-3">
                <p className="text-xs font-medium text-muted">Quick add</p>
                <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); addNode() }}>
                  <Input value={nodeLabel} onChange={(e) => setNodeLabel(e.target.value)} placeholder="Component name, e.g. SyncWorker" className="max-w-56" aria-label="New component name" />
                  <div className="flex gap-1">
                    {([['box', Square], ['db', Database], ['round', Circle]] as const).map(([k, Icon]) => (
                      <Button key={k} size="icon" variant={shape === k ? 'primary' : 'secondary'} onClick={() => setShape(k)} aria-label={`Shape ${k}`} title={k === 'db' ? 'Database' : k === 'round' ? 'Rounded' : 'Box'}><Icon size={13} /></Button>
                    ))}
                  </div>
                  <Button type="submit" size="sm" disabled={!nodeLabel.trim()}><Plus size={13} /> Add component</Button>
                </form>
                <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); addEdge() }}>
                  <Select label="From" value={from} onChange={setFrom} options={[{ value: '', label: 'From…' }, ...nodeIds.map((n) => ({ value: n, label: n }))]} />
                  <Select label="To" value={to} onChange={setTo} options={[{ value: '', label: 'To…' }, ...nodeIds.map((n) => ({ value: n, label: n }))]} />
                  <Input value={edgeLabel} onChange={(e) => setEdgeLabel(e.target.value)} placeholder="label (optional)" className="max-w-40" aria-label="Connection label" />
                  <Button type="submit" size="sm" disabled={!from || !to}><Link2 size={13} /> Connect</Button>
                </form>
              </div>
            ) : <p className="text-xs text-muted">Quick-add helpers are available for flowchart diagrams.</p>}
          </div>
        </Card>
        <div className="space-y-2">
          <Mermaid chart={preview || 'flowchart TB\n  A[Empty diagram]'} onError={setDiagramError} className="min-h-80" />
          {diagramError && <p className="text-xs text-warning">Fix the source to update the preview.</p>}
        </div>
      </div>

      <Card>
        <CardHeader title="Design write-up" subtitle="Structure your answer like an interview: requirements → components → flows → failures → scale → security → testing → trade-offs" />
        <div className="grid gap-4 px-5 pb-5 md:grid-cols-2">
          {NOTE_SECTIONS.map((n) => (
            <label key={n.key} className="block space-y-1">
              <span className="text-xs font-medium">{n.label}</span>
              <Textarea rows={5} value={draft.notes[n.key] ?? ''} placeholder={n.placeholder} onChange={(e) => change({ notes: { ...draft.notes, [n.key]: e.target.value } })} />
            </label>
          ))}
        </div>
      </Card>

      {scenario && (
        <Dialog open={showRef} onOpenChange={setShowRef}>
          <DialogContent title={`Reference: ${scenario.title}`} description="Compare your diagram with the reference architecture." wide className="max-w-5xl">
            <Mermaid chart={scenario.mermaid} expandable={false} />
            <Link to={`/design-lab/${scenario.id}`} className="mt-3 inline-block text-sm text-primary underline">Open the full reference write-up</Link>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
