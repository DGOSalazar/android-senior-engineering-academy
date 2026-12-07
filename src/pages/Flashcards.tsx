import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Brain, Heart, Layers, Pencil, Plus, Trash2, RotateCcw, Sparkles, Trophy } from 'lucide-react'
import { modules, moduleById, lessonById } from '@/content'
import type { CardDifficulty, Flashcard, ModuleId } from '@/content/types'
import { useStore } from '@/store/useStore'
import { allCards, cardStats } from '@/lib/analytics'
import { isDue, isLearned, previewIntervals, type Grade } from '@/lib/srs'
import { Badge, Button, Card, ConfirmDialog, Dialog, DialogContent, Empty, Input, PageHeader, Select, Stat, Tabs, Textarea, Kbd, difficultyTone } from '@/components/ui'
import { Markdown } from '@/components/Markdown'
import { CodeBlock } from '@/components/CodeBlock'
import { cn, dayKey, pct, shuffle } from '@/lib/utils'

type Mode = 'review' | 'browse' | 'stats'
const GRADES: { g: Grade; label: string; key: string; cls: string }[] = [
  { g: 'again', label: 'Again', key: '1', cls: 'border-error/50 text-error hover:bg-error/10' },
  { g: 'hard', label: 'Hard', key: '2', cls: 'border-warning/50 text-warning hover:bg-warning/10' },
  { g: 'good', label: 'Good', key: '3', cls: 'border-primary/50 text-primary hover:bg-primary/10' },
  { g: 'easy', label: 'Easy', key: '4', cls: 'border-success/50 text-success hover:bg-success/10' },
]

export default function Flashcards() {
  const [params, setParams] = useSearchParams()
  const data = useStore()
  const [mode, setMode] = useState<Mode>(params.get('card') ? 'browse' : 'review')
  const moduleFilter = (params.get('module') ?? 'all') as ModuleId | 'all'
  const lessonFilter = params.get('lesson')
  const [editing, setEditing] = useState<Flashcard | 'new' | null>(null)
  const cs = cardStats(data)
  const cards = allCards(data)

  const setModule = (v: string) => {
    if (v === 'all') params.delete('module'); else params.set('module', v)
    params.delete('lesson')
    setParams(params)
  }

  return (
    <div>
      <PageHeader
        icon={<Layers className="text-primary" size={22} />}
        title="Flashcards"
        subtitle="Spaced repetition (simplified SM-2): grade honestly and each card comes back right before you would forget it."
        actions={<Button variant="primary" size="sm" onClick={() => setEditing('new')}><Plus size={14} /> New card</Button>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Due now" value={cs.due.length} hint="Reviews scheduled today or earlier" />
        <Stat label="New available" value={Math.min(cs.newAvailable, cs.unseen.length)} hint={`${cs.unseen.length} never seen`} />
        <Stat label="Learned" value={cs.learned} hint="Interval ≥ 7 days" />
        <Stat label="Retention (30d)" value={cs.retention30 === null ? '—' : pct(cs.retention30)} hint="Recall on repeat reviews" />
        <Stat label="Difficult" value={cs.difficult.length} hint="≥2 lapses or low ease" />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs value={mode} onChange={setMode} tabs={[{ value: 'review', label: 'Review' }, { value: 'browse', label: 'Browse & manage', count: cards.length }, { value: 'stats', label: 'Difficult cards', count: cs.difficult.length }]} />
        <Select label="Module" value={moduleFilter} onChange={setModule} options={[{ value: 'all', label: 'All modules' }, ...modules.map((m) => ({ value: m.id, label: m.title }))]} />
        {lessonFilter && lessonById[lessonFilter] && (
          <Badge tone="primary">Lesson: {lessonById[lessonFilter].title} <button className="ml-1 cursor-pointer" onClick={() => { params.delete('lesson'); setParams(params) }} aria-label="Clear lesson filter">×</button></Badge>
        )}
      </div>
      {mode === 'review' && <Review moduleFilter={moduleFilter} lessonFilter={lessonFilter} />}
      {mode === 'browse' && <Browse moduleFilter={moduleFilter} lessonFilter={lessonFilter} onEdit={setEditing} focusId={params.get('card')} />}
      {mode === 'stats' && <Difficult cards={cs.difficult} />}
      <CardEditor card={editing} onClose={() => setEditing(null)} />
    </div>
  )
}

function useFiltered(moduleFilter: ModuleId | 'all', lessonFilter: string | null) {
  const custom = useStore((s) => s.customFlashcards)
  return useMemo(
    () => allCards({ customFlashcards: custom }).filter((c) => (moduleFilter === 'all' || c.moduleId === moduleFilter) && (!lessonFilter || c.lessonId === lessonFilter)),
    [custom, moduleFilter, lessonFilter],
  )
}

function Review({ moduleFilter, lessonFilter }: { moduleFilter: ModuleId | 'all'; lessonFilter: string | null }) {
  const states = useStore((s) => s.cards)
  const favorites = useStore((s) => s.favorites)
  const { gradeCard, toggleFavorite } = useStore.getState()
  const pool = useFiltered(moduleFilter, lessonFilter)
  const [queue, setQueue] = useState<string[] | null>(null)
  const [ahead, setAhead] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const today = dayKey()
  const newAvailable = cardStats(useStore.getState()).newAvailable

  // Build the session queue once per filter: due reviews first, then a capped number of new cards.
  useEffect(() => {
    const s = useStore.getState().cards
    const due = pool.filter((c) => s[c.id] && isDue(s[c.id], today)).sort((a, b) => s[a.id].due.localeCompare(s[b.id].due))
    const fresh = pool.filter((c) => !s[c.id]).slice(0, newAvailable)
    const extra = ahead ? shuffle(pool.filter((c) => s[c.id] && !isDue(s[c.id], today))).slice(0, 20) : []
    setQueue([...due.map((c) => c.id), ...fresh.map((c) => c.id), ...extra.map((c) => c.id)])
    setRevealed(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, ahead])

  const current = queue?.length ? pool.find((c) => c.id === queue[0]) : undefined

  const grade = (g: Grade) => {
    if (!current || !queue) return
    gradeCard(current.id, g, current.moduleId)
    setReviewed((n) => n + 1)
    setRevealed(false)
    // "Again" puts the card back near the end of this session (relearning step).
    setQueue(g === 'again' ? [...queue.slice(1, 4), current.id, ...queue.slice(4)] : queue.slice(1))
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || document.querySelector('[role="dialog"]')) return
      if (e.key === ' ' && current) { e.preventDefault(); setRevealed(true) }
      if (revealed && ['1', '2', '3', '4'].includes(e.key)) grade(GRADES[Number(e.key) - 1].g)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!queue) return null
  if (!current)
    return (
      <Empty icon={<Trophy size={26} className="text-success" />} title={reviewed ? `Session complete — ${reviewed} review${reviewed > 1 ? 's' : ''} done` : 'Nothing due right now'}
        action={<div className="flex gap-2">
          <Button onClick={() => setAhead((a) => !a)}><Sparkles size={14} /> {ahead ? 'Rebuild queue' : 'Study ahead (20 random seen cards)'}</Button>
        </div>}>
        {pool.length === 0 ? 'No cards match this filter.' : 'Due cards and today’s new-card allowance are done. Come back tomorrow — or study ahead (this reschedules the cards you grade).'}
      </Empty>
    )

  const st = states[current.id]
  const prev = previewIntervals(st, today)
  const fav = favorites.includes(`flashcard:${current.id}`)

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-2 flex items-center justify-between text-xs text-muted">
        <span>{queue.length} left in session · {reviewed} reviewed</span>
        <span className="flex items-center gap-2">
          {!st ? <Badge tone="primary">new</Badge> : <Badge tone="muted">interval {st.interval}d · ease {st.ease}</Badge>}
          <Badge tone={difficultyTone(current.difficulty)}>{current.difficulty}</Badge>
        </span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={current.id + String(revealed)} initial={{ opacity: 0, rotateX: -8 }} animate={{ opacity: 1, rotateX: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <Card className="min-h-72 p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs text-muted">{moduleById[current.moduleId].title}{current.id.startsWith('custom') && ' · custom'}</span>
              <button onClick={() => toggleFavorite(`flashcard:${current.id}`)} aria-label={fav ? 'Remove from favorites' : 'Add to favorites'} className="cursor-pointer">
                <Heart size={16} className={fav ? 'fill-error text-error' : 'text-muted'} />
              </button>
            </div>
            <div className="text-lg font-medium leading-relaxed"><Markdown>{current.front}</Markdown></div>
            {revealed && (
              <div className="mt-5 space-y-3 border-t border-border pt-5">
                <Markdown className="text-[0.95rem]">{current.back}</Markdown>
                {current.code && <CodeBlock code={current.code} playground={false} />}
                {current.explanation && <p className="rounded-md bg-card-2 p-3 text-xs leading-relaxed text-muted">{current.explanation}</p>}
                {current.lessonId && lessonById[current.lessonId] && <Link to={`/lesson/${current.lessonId}`} className="text-xs text-primary underline">Related lesson: {lessonById[current.lessonId].title}</Link>}
              </div>
            )}
          </Card>
        </motion.div>
      </AnimatePresence>
      <div className="mt-4">
        {!revealed ? (
          <Button variant="primary" size="lg" className="w-full justify-center" onClick={() => setRevealed(true)}>Show answer <Kbd>Space</Kbd></Button>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map(({ g, label, key, cls }) => (
              <button key={g} onClick={() => grade(g)} className={cn('flex flex-col items-center rounded-lg border bg-card py-2.5 text-sm font-medium transition-colors cursor-pointer', cls)}>
                {label}
                <span className="mt-0.5 text-[10px] font-normal text-muted">{prev[g] === 0 ? 'today' : `${prev[g]}d`} · {key}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Browse({ moduleFilter, lessonFilter, onEdit, focusId }: { moduleFilter: ModuleId | 'all'; lessonFilter: string | null; onEdit: (c: Flashcard) => void; focusId: string | null }) {
  const pool = useFiltered(moduleFilter, lessonFilter)
  const states = useStore((s) => s.cards)
  const favorites = useStore((s) => s.favorites)
  const { toggleFavorite, deleteCustomCard } = useStore.getState()
  const [q, setQ] = useState('')
  const [show, setShow] = useState<'all' | 'favorites' | 'custom' | 'learned' | 'unseen'>('all')
  const [open, setOpen] = useState<string | null>(focusId)
  const [del, setDel] = useState<Flashcard | null>(null)

  useEffect(() => { if (focusId) setTimeout(() => document.getElementById(`card-${focusId}`)?.scrollIntoView({ block: 'center' }), 50) }, [focusId])

  const list = pool.filter((c) => {
    if (q && !`${c.front} ${c.back} ${c.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase())) return false
    if (show === 'favorites' && !favorites.includes(`flashcard:${c.id}`)) return false
    if (show === 'custom' && !c.id.startsWith('custom')) return false
    if (show === 'learned' && !isLearned(states[c.id])) return false
    if (show === 'unseen' && states[c.id]) return false
    return true
  })

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cards…" className="max-w-xs" aria-label="Search cards" />
        <Select label="Show" value={show} onChange={setShow} options={[{ value: 'all', label: 'All cards' }, { value: 'favorites', label: 'Favorites' }, { value: 'custom', label: 'My custom cards' }, { value: 'learned', label: 'Learned' }, { value: 'unseen', label: 'Never reviewed' }]} />
      </div>
      {list.length === 0 ? <Empty title="No cards match" /> : (
        <div className="grid gap-2 md:grid-cols-2">
          {list.map((c) => {
            const st = states[c.id]
            const fav = favorites.includes(`flashcard:${c.id}`)
            const isOpen = open === c.id
            return (
              <Card key={c.id} id={`card-${c.id}`} className={cn('p-4', focusId === c.id && 'border-primary')}>
                <div className="flex items-start gap-3">
                  <button onClick={() => setOpen(isOpen ? null : c.id)} className="min-w-0 flex-1 text-left text-sm font-medium cursor-pointer">{c.front}</button>
                  <button onClick={() => toggleFavorite(`flashcard:${c.id}`)} aria-label="Toggle favorite" className="cursor-pointer"><Heart size={14} className={fav ? 'fill-error text-error' : 'text-muted'} /></button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge tone="muted">{moduleById[c.moduleId].title}</Badge>
                  <Badge tone={difficultyTone(c.difficulty)}>{c.difficulty}</Badge>
                  {st ? <Badge tone={isLearned(st) ? 'success' : 'default'}>{isLearned(st) ? 'learned' : `due ${st.due}`}</Badge> : <Badge tone="primary">new</Badge>}
                  {c.id.startsWith('custom') && <Badge tone="warning">custom</Badge>}
                </div>
                {isOpen && (
                  <div className="mt-3 space-y-2 border-t border-border pt-3 text-sm">
                    <Markdown>{c.back}</Markdown>
                    {c.code && <CodeBlock code={c.code} playground={false} />}
                    {c.explanation && <p className="text-xs text-muted">{c.explanation}</p>}
                  </div>
                )}
                {c.id.startsWith('custom') && (
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => onEdit(c)}><Pencil size={12} /> Edit</Button>
                    <Button size="sm" variant="danger" onClick={() => setDel(c)}><Trash2 size={12} /> Delete</Button>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
      <ConfirmDialog open={!!del} onOpenChange={(o) => !o && setDel(null)} title="Delete this card?" confirmLabel="Delete card"
        description={<>“{del?.front}” and its review history will be removed. This can’t be undone.</>} onConfirm={() => del && deleteCustomCard(del.id)} />
    </div>
  )
}

function Difficult({ cards }: { cards: Flashcard[] }) {
  const states = useStore((s) => s.cards)
  const { gradeCard } = useStore.getState()
  if (!cards.length) return <Empty icon={<Brain size={24} />} title="No difficult cards">Cards you fail twice or that drop to a low ease factor will be collected here.</Empty>
  return (
    <Card className="divide-y divide-border">
      {cards.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm">{c.front}</div>
            <div className="text-xs text-muted">{states[c.id].lapses} lapses · ease {states[c.id].ease} · due {states[c.id].due}</div>
          </div>
          <Button size="sm" onClick={() => gradeCard(c.id, 'again', c.moduleId)} title="Puts the card back in today's queue"><RotateCcw size={12} /> Relearn today</Button>
        </div>
      ))}
    </Card>
  )
}

function CardEditor({ card, onClose }: { card: Flashcard | 'new' | null; onClose: () => void }) {
  const { addCustomCard, updateCustomCard } = useStore.getState()
  const empty = { front: '', back: '', explanation: '', code: '', moduleId: 'kotlin' as ModuleId, difficulty: 'medium' as CardDifficulty, tags: '' }
  const [f, setF] = useState(empty)
  useEffect(() => {
    if (card && card !== 'new') setF({ front: card.front, back: card.back, explanation: card.explanation ?? '', code: card.code ?? '', moduleId: card.moduleId, difficulty: card.difficulty, tags: card.tags.join(', ') })
    else setF(empty)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card])

  const save = () => {
    const payload = {
      front: f.front.trim(), back: f.back.trim(), explanation: f.explanation.trim() || undefined, code: f.code.trim() || undefined,
      moduleId: f.moduleId, difficulty: f.difficulty, tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
    }
    if (card === 'new') addCustomCard(payload)
    else if (card) updateCustomCard({ ...card, ...payload })
    onClose()
  }

  return (
    <Dialog open={!!card} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={card === 'new' ? 'New flashcard' : 'Edit flashcard'} description="Custom cards join the same spaced-repetition schedule." wide>
        <form onSubmit={(e) => { e.preventDefault(); save() }} className="space-y-3">
          <Field label="Front (question) *"><Textarea required rows={2} value={f.front} onChange={(e) => setF({ ...f, front: e.target.value })} /></Field>
          <Field label="Back (answer, Markdown) *"><Textarea required rows={3} value={f.back} onChange={(e) => setF({ ...f, back: e.target.value })} /></Field>
          <Field label="Explanation"><Textarea rows={2} value={f.explanation} onChange={(e) => setF({ ...f, explanation: e.target.value })} /></Field>
          <Field label="Code example"><Textarea rows={4} className="font-mono text-xs" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Module"><Select label="Module" value={f.moduleId} onChange={(v) => setF({ ...f, moduleId: v })} options={modules.map((m) => ({ value: m.id, label: m.title }))} className="w-full [&_select]:w-full" /></Field>
            <Field label="Difficulty"><Select label="Difficulty" value={f.difficulty} onChange={(v) => setF({ ...f, difficulty: v })} options={[{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]} className="w-full [&_select]:w-full" /></Field>
            <Field label="Tags (comma separated)"><Input value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary">Save card</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1"><span className="text-xs text-muted">{label}</span>{children}</label>
}
