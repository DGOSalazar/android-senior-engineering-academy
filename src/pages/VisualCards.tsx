import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Heart, Shapes, Lightbulb, Network, Columns2, Workflow, Bug } from 'lucide-react'
import { visualCards, modules, moduleById } from '@/content'
import type { ModuleId, VisualCardType } from '@/content/types'
import { useStore } from '@/store/useStore'
import { Badge, Card, Empty, Input, PageHeader, Select, Progress } from '@/components/ui'

export const TYPE_META: Record<VisualCardType, { label: string; icon: typeof Shapes; tone: 'primary' | 'success' | 'warning' | 'error' | 'default' }> = {
  concept: { label: 'Concept', icon: Lightbulb, tone: 'primary' },
  architecture: { label: 'Architecture', icon: Network, tone: 'success' },
  comparison: { label: 'Comparison', icon: Columns2, tone: 'warning' },
  flow: { label: 'Flow', icon: Workflow, tone: 'default' },
  debugging: { label: 'Debugging', icon: Bug, tone: 'error' },
}

export default function VisualCards() {
  const [params, setParams] = useSearchParams()
  const understood = useStore((s) => s.understood)
  const favorites = useStore((s) => s.favorites)
  const moduleId = (params.get('module') ?? 'all') as ModuleId | 'all'
  const [type, setType] = useState<VisualCardType | 'all'>('all')
  const [status, setStatus] = useState<'all' | 'understood' | 'todo' | 'favorites'>('all')
  const [q, setQ] = useState('')

  const list = visualCards.filter((v) => {
    if (moduleId !== 'all' && v.moduleId !== moduleId) return false
    if (type !== 'all' && v.type !== type) return false
    if (status === 'understood' && !understood.includes(v.id)) return false
    if (status === 'todo' && understood.includes(v.id)) return false
    if (status === 'favorites' && !favorites.includes(`visual:${v.id}`)) return false
    if (q && !`${v.title} ${v.subtitle}`.toLowerCase().includes(q.toLowerCase())) return false
    return true
  })
  const usedModules = modules.filter((m) => visualCards.some((v) => v.moduleId === m.id))
  const doneCount = visualCards.filter((v) => understood.includes(v.id)).length

  return (
    <div>
      <PageHeader icon={<Shapes className="text-primary" size={22} />} title="Visual Learning Cards"
        subtitle="Concept, architecture, comparison, flow and debugging cards — the mental models interviewers expect you to draw on a whiteboard." />
      <div className="mb-4 flex items-center gap-3 text-xs text-muted"><Progress value={doneCount / visualCards.length} className="max-w-56" /> {doneCount}/{visualCards.length} understood</div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter cards…" className="max-w-xs" aria-label="Filter cards" />
        <Select label="Type" value={type} onChange={setType} options={[{ value: 'all', label: 'All types' }, ...(Object.keys(TYPE_META) as VisualCardType[]).map((t) => ({ value: t, label: TYPE_META[t].label }))]} />
        <Select label="Module" value={moduleId} onChange={(v) => { if (v === 'all') params.delete('module'); else params.set('module', v); setParams(params) }} options={[{ value: 'all', label: 'All modules' }, ...usedModules.map((m) => ({ value: m.id, label: m.title }))]} />
        <Select label="Status" value={status} onChange={setStatus} options={[{ value: 'all', label: 'Any status' }, { value: 'todo', label: 'Not yet understood' }, { value: 'understood', label: 'Understood' }, { value: 'favorites', label: 'Favorites' }]} />
      </div>
      {list.length === 0 ? <Empty title="No cards match" /> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((v) => {
            const meta = TYPE_META[v.type]
            const Icon = meta.icon
            return (
              <Link key={v.id} to={`/visual/${v.id}`}>
                <Card className="group h-full p-4 transition-colors hover:border-primary/50">
                  <div className="mb-3 flex items-center justify-between">
                    <Badge tone={meta.tone}><Icon size={11} /> {meta.label}</Badge>
                    <span className="flex items-center gap-1.5">
                      {favorites.includes(`visual:${v.id}`) && <Heart size={13} className="fill-error text-error" />}
                      {understood.includes(v.id) && <CheckCircle2 size={14} className="text-success" />}
                    </span>
                  </div>
                  <h3 className="font-semibold group-hover:text-primary">{v.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{v.subtitle}</p>
                  <p className="mt-3 text-[11px] text-muted">{moduleById[v.moduleId].title}</p>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
