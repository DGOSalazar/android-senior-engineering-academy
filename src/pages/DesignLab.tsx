import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Network, Plus, Trash2, PencilRuler, ArrowRight } from 'lucide-react'
import { designScenarios } from '@/content'
import { useStore } from '@/store/useStore'
import { Badge, Button, Card, CardHeader, ConfirmDialog, Empty, PageHeader, difficultyTone } from '@/components/ui'
import { relativeTime, uid } from '@/lib/utils'
import { BLANK_DIAGRAM, NOTE_SECTIONS } from './designShared'

export default function DesignLab() {
  const designs = useStore((s) => s.designs)
  const { saveDesign, deleteDesign } = useStore.getState()
  const navigate = useNavigate()
  const [del, setDel] = useState<string | null>(null)
  const list = Object.values(designs).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  const newBlank = () => {
    const id = uid('design')
    saveDesign({ id, title: 'Untitled design', mermaid: BLANK_DIAGRAM, notes: Object.fromEntries(NOTE_SECTIONS.map((s) => [s.key, ''])) })
    navigate(`/design-lab/workspace/${id}`)
  }

  return (
    <div>
      <PageHeader icon={<Network className="text-primary" size={22} />} title="System Design Lab"
        subtitle="Study six reference designs end to end, then practise in your own workspace: draw the architecture as a live diagram and write up requirements, failures and trade-offs."
        actions={<Button variant="primary" onClick={newBlank}><Plus size={14} /> New blank workspace</Button>} />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {designScenarios.map((s) => (
          <Link key={s.id} to={`/design-lab/${s.id}`}>
            <Card className="group flex h-full flex-col p-5 transition-colors hover:border-primary/50">
              <div className="mb-2 flex items-center justify-between"><Badge tone={difficultyTone(s.difficulty)}>{s.difficulty}</Badge><span className="text-[11px] text-muted">{s.components.length} components</span></div>
              <h3 className="font-semibold group-hover:text-primary">{s.title}</h3>
              <p className="mt-1 flex-1 text-sm text-muted">{s.summary}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs text-primary">Study the design <ArrowRight size={12} /></span>
            </Card>
          </Link>
        ))}
      </div>
      <Card className="mt-6">
        <CardHeader title="My workspaces" icon={<PencilRuler size={15} />} subtitle="Saved locally; included in data export" />
        <div className="px-5 pb-5">
          {list.length === 0 ? <Empty title="No workspaces yet">Start blank, or open a reference scenario and click “Practise this design”.</Empty> : (
            <div className="divide-y divide-border">
              {list.map((d) => (
                <div key={d.id} className="flex items-center gap-3 py-2.5">
                  <Link to={`/design-lab/workspace/${d.id}`} className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium hover:text-primary">{d.title}</div>
                    <div className="text-xs text-muted">{d.scenarioId ? `Based on: ${designScenarios.find((s) => s.id === d.scenarioId)?.title ?? d.scenarioId} · ` : ''}updated {relativeTime(d.updatedAt)}</div>
                  </Link>
                  <Button size="icon" variant="ghost" onClick={() => setDel(d.id)} aria-label={`Delete ${d.title}`}><Trash2 size={14} /></Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
      <ConfirmDialog open={!!del} onOpenChange={(o) => !o && setDel(null)} title="Delete workspace?" confirmLabel="Delete"
        description="The diagram and all notes in this workspace will be permanently removed from this browser." onConfirm={() => del && deleteDesign(del)} />
    </div>
  )
}
