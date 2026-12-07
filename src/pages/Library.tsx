import { Link } from 'react-router-dom'
import { Bookmark, Heart, History, Trash2 } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { lessonById, questionById, challengeById, visualCards, flashcards } from '@/content'
import { Button, Card, CardHeader, Empty, PageHeader } from '@/components/ui'
import { relativeTime } from '@/lib/utils'

function resolve(key: string): { title: string; href: string; kind: string } | null {
  const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)]
  if (kind === 'lesson' && lessonById[id]) return { title: lessonById[id].title, href: `/lesson/${id}`, kind: 'Lesson' }
  if (kind === 'question' && questionById[id]) return { title: questionById[id].question.replace(/[`*]/g, ''), href: `/interview?q=${id}`, kind: 'Question' }
  if (kind === 'challenge' && challengeById[id]) return { title: challengeById[id].title, href: `/challenges/${id}`, kind: 'Challenge' }
  if (kind === 'visual') { const v = visualCards.find((x) => x.id === id); if (v) return { title: v.title, href: `/visual/${id}`, kind: 'Visual card' } }
  if (kind === 'flashcard') {
    const c = flashcards.find((x) => x.id === id) ?? useStore.getState().customFlashcards.find((x) => x.id === id)
    if (c) return { title: c.front, href: `/flashcards?card=${id}`, kind: 'Flashcard' }
  }
  return null
}

export default function Library() {
  const bookmarks = useStore((s) => s.bookmarks)
  const favorites = useStore((s) => s.favorites)
  const recent = useStore((s) => s.recent)
  const { toggleBookmark, toggleFavorite } = useStore.getState()

  return (
    <div>
      <PageHeader title="Saved & Recent" subtitle="Bookmarks (lessons, questions, challenges), favorites (visual cards, flashcards) and your recently viewed items." />
      <div className="grid gap-4 lg:grid-cols-3">
        <ListCard title="Bookmarks" icon={<Bookmark size={15} className="text-primary" />} keys={bookmarks} onRemove={toggleBookmark} empty="Use the Bookmark button on lessons, interview questions and challenges." />
        <ListCard title="Favorites" icon={<Heart size={15} className="text-error" />} keys={favorites} onRemove={toggleFavorite} empty="Tap the heart on visual cards and flashcards." />
        <Card>
          <CardHeader title="Recently viewed" icon={<History size={15} />} />
          <div className="px-3 pb-4">
            {recent.length === 0 ? <p className="px-2 text-sm text-muted">Nothing viewed yet.</p> : recent.map((r) => (
              <Link key={r.key} to={r.href} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-card-2">
                <span className="truncate">{r.title}</span><span className="shrink-0 text-[11px] text-muted">{relativeTime(r.at)}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

function ListCard({ title, icon, keys, onRemove, empty }: { title: string; icon: React.ReactNode; keys: string[]; onRemove: (k: string) => void; empty: string }) {
  const items = keys.map((k) => ({ k, r: resolve(k) })).filter((x) => x.r)
  return (
    <Card>
      <CardHeader title={`${title} (${items.length})`} icon={icon} />
      <div className="px-3 pb-4">
        {items.length === 0 ? <div className="px-2"><Empty title={`No ${title.toLowerCase()} yet`}>{empty}</Empty></div> : items.map(({ k, r }) => (
          <div key={k} className="group flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-card-2">
            <Link to={r!.href} className="min-w-0 flex-1">
              <div className="truncate text-sm">{r!.title}</div>
              <div className="text-[11px] text-muted">{r!.kind}</div>
            </Link>
            <Button size="icon" variant="ghost" onClick={() => onRemove(k)} aria-label={`Remove ${r!.title}`}><Trash2 size={13} /></Button>
          </div>
        ))}
      </div>
    </Card>
  )
}
