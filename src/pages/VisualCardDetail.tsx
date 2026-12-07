import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, Heart, BookOpen, ArrowLeft, ArrowRight } from 'lucide-react'
import { visualCards, moduleById, lessonById } from '@/content'
import { useStore } from '@/store/useStore'
import { Badge, Button, Card } from '@/components/ui'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { Markdown } from '@/components/Markdown'
import { VisualCardBody } from '@/components/VisualCardBody'
import { NotFound } from '@/components/NotFound'
import { TYPE_META } from './VisualCards'

export default function VisualCardDetail() {
  const { id = '' } = useParams()
  const idx = visualCards.findIndex((v) => v.id === id)
  const card = visualCards[idx]
  const understood = useStore((s) => s.understood.includes(id))
  const fav = useStore((s) => s.favorites.includes(`visual:${id}`))
  const { toggleUnderstood, toggleFavorite, visit } = useStore.getState()
  useEffect(() => { if (card) visit(`visual:${card.id}`, `Visual: ${card.title}`, `/visual/${card.id}`) }, [card, visit])
  if (!card) return <NotFound what="Visual card" />
  const meta = TYPE_META[card.type]
  const related = card.related.map((r) => visualCards.find((v) => v.id === r)).filter((x): x is NonNullable<typeof x> => !!x)
  const prev = visualCards[idx - 1]
  const next = visualCards[idx + 1]

  return (
    <div className="mx-auto max-w-5xl">
      <Breadcrumbs items={[{ label: 'Visual Cards', to: '/visual' }, { label: meta.label }, { label: card.title }]} />
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex gap-2"><Badge tone={meta.tone}>{meta.label} card</Badge><Badge tone="muted">{moduleById[card.moduleId].title}</Badge></div>
          <h1 className="text-2xl font-semibold tracking-tight">{card.title}</h1>
          <p className="mt-1 text-sm text-muted">{card.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => toggleFavorite(`visual:${card.id}`)}><Heart size={14} className={fav ? 'fill-error text-error' : ''} /> {fav ? 'Favorited' : 'Favorite'}</Button>
          <Button size="sm" variant={understood ? 'success' : 'primary'} onClick={() => toggleUnderstood(card.id, card.title, card.moduleId)}>
            <CheckCircle2 size={14} /> {understood ? 'Understood' : 'Mark as understood'}
          </Button>
        </div>
      </div>
      <VisualCardBody card={card} />
      <Card className="mt-6 p-5">
        <h2 className="mb-2 text-sm font-semibold">Detailed explanation</h2>
        <Markdown>{card.detail}</Markdown>
        {card.lessonId && lessonById[card.lessonId] && (
          <Link to={`/lesson/${card.lessonId}`} className="mt-4 inline-flex items-center gap-1.5 text-sm text-primary"><BookOpen size={14} /> Full lesson: {lessonById[card.lessonId].title}</Link>
        )}
      </Card>
      {related.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2 text-sm font-semibold">Related cards</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {related.map((r) => (
              <Link key={r.id} to={`/visual/${r.id}`} className="rounded-lg border border-border p-3 hover:border-primary/50">
                <Badge tone={TYPE_META[r.type].tone}>{TYPE_META[r.type].label}</Badge>
                <div className="mt-1.5 text-sm font-medium">{r.title}</div>
              </Link>
            ))}
          </div>
        </div>
      )}
      <div className="mt-6 flex justify-between border-t border-border pt-4">
        {prev ? <Link to={`/visual/${prev.id}`}><Button size="sm"><ArrowLeft size={13} /> {prev.title}</Button></Link> : <span />}
        {next && <Link to={`/visual/${next.id}`}><Button size="sm">{next.title} <ArrowRight size={13} /></Button></Link>}
      </div>
    </div>
  )
}
