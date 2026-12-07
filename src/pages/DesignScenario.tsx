import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, PencilRuler, ShieldCheck, TestTube2, TrendingUp, TriangleAlert, Scale } from 'lucide-react'
import { designScenarios } from '@/content'
import { useStore } from '@/store/useStore'
import { Badge, Button, Card, CardHeader, difficultyTone } from '@/components/ui'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { Mermaid } from '@/components/Mermaid'
import { NotFound } from '@/components/NotFound'
import { uid } from '@/lib/utils'
import { NOTE_SECTIONS } from './designShared'

export default function DesignScenarioPage() {
  const { id = '' } = useParams()
  const s = designScenarios.find((x) => x.id === id)
  const { saveDesign, visit } = useStore.getState()
  const navigate = useNavigate()
  useEffect(() => { if (s) visit(`design:${s.id}`, `Design: ${s.title}`, `/design-lab/${s.id}`) }, [s, visit])
  if (!s) return <NotFound what="Scenario" />

  const practise = () => {
    const wid = uid('design')
    saveDesign({ id: wid, title: `My take: ${s.title}`, scenarioId: s.id, mermaid: 'flowchart TB\n  UI[UI layer] --> VM[ViewModel]', notes: Object.fromEntries(NOTE_SECTIONS.map((n) => [n.key, ''])) })
    navigate(`/design-lab/workspace/${wid}`)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Breadcrumbs items={[{ label: 'System Design Lab', to: '/design-lab' }, { label: s.title }]} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-3xl">
          <Badge tone={difficultyTone(s.difficulty)}>{s.difficulty}</Badge>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{s.title}</h1>
          <p className="mt-1 text-sm text-muted">{s.summary}</p>
        </div>
        <Button variant="primary" onClick={practise}><PencilRuler size={14} /> Practise this design (blank workspace)</Button>
      </div>

      <Card className="p-5">
        <h2 className="mb-2 text-sm font-semibold">Requirements</h2>
        <p className="text-sm leading-relaxed">{s.requirements}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <List title="Functional" items={s.functional} />
          <List title="Non-functional" items={s.nonFunctional} />
          <List title="Constraints" items={s.constraints} />
        </div>
      </Card>

      <div>
        <h2 className="mb-2 text-sm font-semibold">Architecture</h2>
        <Mermaid chart={s.mermaid} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Components" />
          <div className="space-y-2 px-5 pb-5">
            {s.components.map((c) => <div key={c.name} className="rounded-lg border border-border p-3"><div className="text-sm font-medium">{c.name}</div><div className="mt-0.5 text-xs leading-relaxed text-muted">{c.responsibility}</div></div>)}
          </div>
        </Card>
        <Card>
          <CardHeader title="Data flow" />
          <ol className="space-y-2 px-5 pb-5">
            {s.dataFlow.map((d, i) => <li key={i} className="flex gap-3 text-sm"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-xs text-primary">{i + 1}</span>{d}</li>)}
          </ol>
        </Card>
      </div>

      <Card>
        <CardHeader title="Failure scenarios" icon={<TriangleAlert size={15} className="text-warning" />} />
        <div className="overflow-x-auto px-5 pb-5">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1 pr-4">Scenario</th><th className="py-1">Mitigation</th></tr></thead>
            <tbody>{s.failures.map((f) => <tr key={f.scenario} className="border-t border-border align-top"><td className="py-2 pr-4 font-medium">{f.scenario}</td><td className="py-2 text-muted">{f.mitigation}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5"><List title="Scalability" icon={<TrendingUp size={14} className="text-primary" />} items={s.scalability} /></Card>
        <Card className="p-5"><List title="Security" icon={<ShieldCheck size={14} className="text-success" />} items={s.security} /></Card>
        <Card className="p-5"><List title="Testing strategy" icon={<TestTube2 size={14} className="text-warning" />} items={s.testing} /></Card>
      </div>

      <Card>
        <CardHeader title="Trade-offs" icon={<Scale size={15} />} />
        <div className="space-y-2 px-5 pb-5">
          {s.tradeoffs.map((t) => (
            <div key={t.decision} className="rounded-lg border border-border p-3 text-sm">
              <div className="font-medium">{t.decision}</div>
              <div className="mt-1 text-xs text-muted">Options: {t.options}</div>
              <div className="mt-1 flex gap-1.5 text-xs"><CheckCircle2 size={13} className="shrink-0 text-success" />{t.choice}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

function List({ title, items, icon }: { title: string; items: string[]; icon?: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{icon}{title}</h3>
      <ul className="space-y-1.5 text-sm">{items.map((i) => <li key={i} className="flex gap-2"><span className="text-primary">•</span>{i}</li>)}</ul>
    </div>
  )
}
