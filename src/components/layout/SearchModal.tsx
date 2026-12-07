import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { BookOpen, Boxes, Code2, FileQuestion, Layers, Network, Search, Shapes, Swords } from 'lucide-react'
import { search, type SearchKind } from '@/lib/search'
import { cn } from '@/lib/utils'
import { Kbd } from '../ui'
import { useStore } from '@/store/useStore'

const ICONS: Record<SearchKind, typeof BookOpen> = {
  Module: Boxes, Lesson: BookOpen, Flashcard: Layers, Question: FileQuestion, Challenge: Swords, Visual: Shapes, Design: Network, Example: Code2,
}
const KINDS: SearchKind[] = ['Lesson', 'Module', 'Question', 'Flashcard', 'Challenge', 'Visual', 'Design', 'Example']

export function SearchModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [q, setQ] = useState('')
  const [kinds, setKinds] = useState<SearchKind[]>([])
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const recent = useStore((s) => s.recent)
  const listRef = useRef<HTMLDivElement>(null)

  const results = useMemo(() => search(q, { kinds, limit: 40 }), [q, kinds])
  useEffect(() => setActive(0), [q, kinds])
  useEffect(() => { if (!open) { setQ(''); setKinds([]) } }, [open])
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const go = (href: string) => { onOpenChange(false); navigate(href) }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    if (e.key === 'Enter' && results[active]) go(results[active].href)
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content className="fixed left-1/2 top-[12vh] z-50 w-[94vw] max-w-2xl -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-card shadow-2xl" onKeyDown={onKey}>
          <DialogPrimitive.Title className="sr-only">Search</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Search all lessons, flashcards, interview questions, challenges, visual cards and design scenarios.</DialogPrimitive.Description>
          <div className="flex items-center gap-2 border-b border-border px-4">
            <Search size={16} className="text-muted" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search everything… (e.g. stateflow, recomposition, hilt)"
              className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
              aria-label="Search query"
            />
            <Kbd>Esc</Kbd>
          </div>
          <div className="flex flex-wrap gap-1 border-b border-border px-3 py-2">
            {KINDS.map((k) => (
              <button
                key={k}
                onClick={() => setKinds((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]))}
                className={cn('rounded-md border px-2 py-0.5 text-[11px] cursor-pointer', kinds.includes(k) ? 'border-primary/50 bg-primary/15 text-primary' : 'border-border text-muted hover:text-fg')}
              >
                {k}
              </button>
            ))}
          </div>
          <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-2">
            {!q && (
              <div className="p-2">
                <p className="mb-2 text-[11px] uppercase tracking-wide text-muted">Recently viewed</p>
                {recent.length === 0 && <p className="px-1 py-3 text-sm text-muted">Nothing yet — open a lesson, card or challenge and it will show up here.</p>}
                {recent.slice(0, 8).map((r) => (
                  <button key={r.key} onClick={() => go(r.href)} className="block w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-card-2 cursor-pointer">{r.title}</button>
                ))}
              </div>
            )}
            {q && results.length === 0 && <p className="p-6 text-center text-sm text-muted">No results for “{q}”.</p>}
            {results.map((r, i) => {
              const Icon = ICONS[r.kind]
              return (
                <button
                  key={`${r.kind}-${r.id}`}
                  data-idx={i}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r.href)}
                  className={cn('flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left cursor-pointer', i === active ? 'bg-primary/12' : 'hover:bg-card-2')}
                >
                  <Icon size={15} className="mt-0.5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{r.title}</div>
                    <div className="truncate text-xs text-muted">{r.kind} · {r.subtitle}</div>
                  </div>
                </button>
              )
            })}
          </div>
          <div className="flex gap-3 border-t border-border px-4 py-2 text-[11px] text-muted">
            <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> navigate</span><span><Kbd>Enter</Kbd> open</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
