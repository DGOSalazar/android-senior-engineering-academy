import { useState } from 'react'
import { AlertTriangle, Bug, CheckCircle2, ChevronLeft, ChevronRight, Lightbulb, Stethoscope, XCircle } from 'lucide-react'
import type { VisualCard } from '@/content/types'
import { Mermaid } from './Mermaid'
import { CodeBlock } from './CodeBlock'
import { Markdown } from './Markdown'
import { Button } from './ui'
import { cn } from '@/lib/utils'

export function VisualCardBody({ card }: { card: VisualCard }) {
  return (
    <div className="space-y-5">
      {card.type === 'concept' && <Concept card={card} />}
      {card.type === 'architecture' && <Architecture card={card} />}
      {card.type === 'comparison' && <Comparison card={card} />}
      {card.type === 'flow' && <Flow card={card} />}
      {card.type === 'debugging' && <Debugging card={card} />}
      {card.type !== 'debugging' && card.code && <CodeBlock code={card.code} title="Example" />}
      {card.mistakes?.length ? (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><AlertTriangle size={15} className="text-error" /> Common mistakes</h3>
          <ul className="space-y-1.5">{card.mistakes.map((m) => <li key={m} className="rounded-lg border border-error/25 bg-error/5 px-3 py-2 text-sm">{m}</li>)}</ul>
        </div>
      ) : null}
    </div>
  )
}

function Concept({ card }: { card: VisualCard }) {
  return (
    <>
      {card.definition && (
        <div className="rounded-xl border border-primary/30 bg-primary/8 p-5">
          <div className="mb-1 text-[11px] uppercase tracking-wide text-primary">Definition</div>
          <p className="text-base leading-relaxed">{card.definition}</p>
        </div>
      )}
      {card.purpose && (
        <div>
          <h3 className="mb-1 text-sm font-semibold">Purpose</h3>
          <p className="text-sm leading-relaxed text-muted">{card.purpose}</p>
        </div>
      )}
      {card.keyPoints?.length ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {card.keyPoints.map((k, i) => (
            <div key={k} className="flex gap-3 rounded-lg border border-border bg-card p-3 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-xs font-semibold text-primary">{i + 1}</span>{k}
            </div>
          ))}
        </div>
      ) : null}
      {card.whenToUse?.length ? (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Lightbulb size={15} className="text-warning" /> When to use</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {card.whenToUse.map((w) => (
              <div key={w.label} className="rounded-lg border border-border p-3">
                <div className="text-sm font-medium">{w.label}</div>
                <div className="mt-0.5 text-xs leading-relaxed text-muted">{w.text}</div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {card.mermaid && <Mermaid chart={card.mermaid} />}
    </>
  )
}

function Architecture({ card }: { card: VisualCard }) {
  const [sel, setSel] = useState<string | null>(card.nodes?.[0]?.id ?? null)
  const node = card.nodes?.find((n) => n.id === sel)
  return (
    <>
      {card.mermaid && <Mermaid chart={card.mermaid} />}
      {card.nodes?.length ? (
        <div className="grid gap-3 md:grid-cols-[220px_1fr]">
          <div className="flex flex-wrap gap-1.5 md:flex-col">
            {card.nodes.map((n) => (
              <button key={n.id} onClick={() => setSel(n.id)} className={cn('rounded-lg border px-3 py-2 text-left text-sm cursor-pointer', sel === n.id ? 'border-primary bg-primary/10' : 'border-border hover:bg-card-2')}>{n.label}</button>
            ))}
          </div>
          {node && (
            <div className="rounded-lg border border-border bg-card-2/40 p-4">
              <div className="mb-1 text-sm font-semibold">{node.label}</div>
              <p className="text-sm leading-relaxed text-muted">{node.detail}</p>
            </div>
          )}
        </div>
      ) : null}
    </>
  )
}

function Comparison({ card }: { card: VisualCard }) {
  return (
    <>
      {card.columns && card.rows && (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-card-2">
                <th className="px-3 py-2 text-left text-xs font-semibold text-muted">Aspect</th>
                {card.columns.map((c) => <th key={c} className="px-3 py-2 text-left font-semibold text-primary">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {card.rows.map((r) => (
                <tr key={r.aspect} className="border-t border-border align-top">
                  <td className="px-3 py-2 text-xs font-medium text-muted">{r.aspect}</td>
                  {r.values.map((v, i) => <td key={i} className="px-3 py-2">{v}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {card.verdict && (
        <div className="flex gap-2 rounded-lg border border-success/30 bg-success/8 p-4 text-sm">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" /><span><b>Rule of thumb: </b>{card.verdict}</span>
        </div>
      )}
      {card.mermaid && <Mermaid chart={card.mermaid} />}
    </>
  )
}

function Flow({ card }: { card: VisualCard }) {
  const steps = card.steps ?? []
  const [i, setI] = useState(0)
  const step = steps[i]
  return (
    <>
      {card.mermaid && <Mermaid chart={card.mermaid} />}
      {steps.length > 0 && (
        <div className="rounded-xl border border-border">
          <div className="flex gap-1 overflow-x-auto border-b border-border p-2">
            {steps.map((s, idx) => (
              <button key={s.title} onClick={() => setI(idx)} className={cn('flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs cursor-pointer', idx === i ? 'bg-primary/15 text-primary' : idx < i ? 'text-success' : 'text-muted hover:text-fg')}>
                <span className={cn('flex h-5 w-5 items-center justify-center rounded-full border text-[10px]', idx === i ? 'border-primary' : idx < i ? 'border-success' : 'border-border')}>{idx + 1}</span>
                {s.title}
              </button>
            ))}
          </div>
          {step && (
            <div className="space-y-3 p-5">
              <h3 className="font-semibold">Step {i + 1}: {step.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{step.detail}</p>
              {step.code && <CodeBlock code={step.code} playground={false} />}
              <div className="flex justify-between pt-1">
                <Button size="sm" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={13} /> Previous step</Button>
                <Button size="sm" variant="primary" disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>Next step <ChevronRight size={13} /></Button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}

function Debugging({ card }: { card: VisualCard }) {
  return (
    <>
      <div className="grid gap-3 md:grid-cols-3">
        {card.problem && <Panel icon={<Bug size={15} className="text-error" />} title="Problem">{card.problem}</Panel>}
        {card.symptom && <Panel icon={<Stethoscope size={15} className="text-warning" />} title="Symptom">{card.symptom}</Panel>}
        {card.cause && <Panel icon={<Lightbulb size={15} className="text-primary" />} title="Root cause">{card.cause}</Panel>}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {card.badCode && <div><div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-error"><XCircle size={13} /> Buggy</div><CodeBlock code={card.badCode} playground={false} /></div>}
        {card.goodCode && <div><div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-success"><CheckCircle2 size={13} /> Fixed</div><CodeBlock code={card.goodCode} playground={false} /></div>}
      </div>
    </>
  )
}

function Panel({ icon, title, children }: { icon: React.ReactNode; title: string; children: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-1 flex items-center gap-1.5 text-sm font-semibold">{icon}{title}</div>
      <div className="text-sm leading-relaxed text-muted"><Markdown>{children}</Markdown></div>
    </div>
  )
}
