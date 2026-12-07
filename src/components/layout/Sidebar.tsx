import { NavLink } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import { NAV } from './nav'
import { cn, dayKey } from '@/lib/utils'
import { useStore } from '@/store/useStore'
import { allLessons } from '@/content'
import { Progress } from '../ui'
import { useMemo } from 'react'
import { cardStats } from '@/lib/analytics'

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const lessons = useStore((s) => s.lessons)
  const cards = useStore((s) => s.cards)
  const custom = useStore((s) => s.customFlashcards)
  const done = Object.values(lessons).filter((l) => l.status === 'completed').length
  const due = useMemo(() => cardStats({ cards, customFlashcards: custom }, dayKey()).due.length, [cards, custom])

  return (
    <nav className="flex h-full flex-col gap-1 p-3" aria-label="Main">
      <div className="mb-4 flex items-center gap-2.5 px-2 pt-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary"><GraduationCap size={18} /></div>
        <div className="leading-tight">
          <div className="text-sm font-semibold">Android Senior</div>
          <div className="text-[11px] text-muted">Engineering Academy</div>
        </div>
      </div>
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
              isActive ? 'bg-primary/12 text-fg font-medium' : 'text-muted hover:bg-card hover:text-fg')
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={16} className={isActive ? 'text-primary' : ''} />
              <span className="flex-1">{label}</span>
              {to === '/flashcards' && due > 0 && <span className="rounded-full bg-warning/15 px-1.5 text-[10px] font-semibold text-warning">{due}</span>}
            </>
          )}
        </NavLink>
      ))}
      <div className="mt-auto rounded-lg border border-border bg-card p-3">
        <div className="mb-1.5 flex justify-between text-[11px] text-muted"><span>Curriculum</span><span>{done}/{allLessons.length} lessons</span></div>
        <Progress value={done / allLessons.length} />
        <p className="mt-2 text-[10px] text-muted">All data stays in this browser.</p>
      </div>
    </nav>
  )
}
