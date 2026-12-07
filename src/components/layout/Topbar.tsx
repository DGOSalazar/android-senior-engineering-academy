import { Menu, Moon, Pause, Play, Search, Sun, Timer, Keyboard } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { dayKey, formatDuration } from '@/lib/utils'
import { Button, Kbd } from '../ui'

export function Topbar({ onMenu, onSearch, onShortcuts }: { onMenu: () => void; onSearch: () => void; onShortcuts: () => void }) {
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const paused = useStore((s) => s.trackingPaused)
  const setPaused = useStore((s) => s.setTrackingPaused)
  const today = useStore((s) => s.studySeconds[dayKey()] ?? 0)

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-bg/85 px-4 backdrop-blur">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label="Open navigation"><Menu size={18} /></Button>
      <button
        onClick={onSearch}
        className="flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-muted hover:border-primary/50 cursor-pointer"
        aria-label="Search everything"
      >
        <Search size={15} />
        <span className="flex-1 text-left">Search lessons, cards, questions…</span>
        <Kbd>Ctrl K</Kbd>
      </button>
      <div className="ml-auto flex items-center gap-1.5">
        <div className="hidden items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs sm:flex" title="Active study time today (counted only while you interact with a visible tab)">
          <Timer size={14} className={paused ? 'text-muted' : 'text-success'} />
          <span className="tabular-nums">{formatDuration(today)}</span>
          <span className="text-muted">today</span>
          <button onClick={() => setPaused(!paused)} className="ml-1 rounded p-0.5 text-muted hover:text-fg cursor-pointer" aria-label={paused ? 'Resume study time tracking' : 'Pause study time tracking'} title={paused ? 'Resume tracking' : 'Pause tracking'}>
            {paused ? <Play size={12} /> : <Pause size={12} />}
          </button>
        </div>
        <Button variant="ghost" size="icon" onClick={onShortcuts} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)"><Keyboard size={17} /></Button>
        <Button variant="ghost" size="icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme" title="Toggle theme">
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </Button>
      </div>
    </header>
  )
}
