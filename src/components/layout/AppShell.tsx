import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { SearchModal } from './SearchModal'
import { NAV } from './nav'
import { Dialog, DialogContent, Kbd } from '../ui'
import { useStudyTracker } from '@/lib/useStudyTracker'

function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  if (!t) return false
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || !!t.closest('.monaco-editor')
}

export function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const gPressed = useRef<number>(0)
  const mainRef = useRef<HTMLElement>(null)
  useStudyTracker()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((o) => !o)
        return
      }
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === '/') { e.preventDefault(); setSearchOpen(true); return }
      if (e.key === '?') { e.preventDefault(); setHelpOpen(true); return }
      if (e.key === 'g') { gPressed.current = Date.now(); return }
      if (Date.now() - gPressed.current < 1200) {
        const item = NAV.find((n) => n.key === e.key)
        gPressed.current = 0
        if (item) { e.preventDefault(); navigate(item.to) }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  useEffect(() => {
    setMobileNav(false)
    if (!location.hash) mainRef.current?.scrollTo({ top: 0 })
  }, [location.pathname, location.hash])

  return (
    <div className="flex h-full">
      <aside className="hidden w-60 shrink-0 border-r border-border bg-bg-2 lg:block">
        <Sidebar />
      </aside>
      <AnimatePresence>
        {mobileNav && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileNav(false)} />
            <motion.aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-border bg-bg-2 lg:hidden" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'tween', duration: 0.2 }}>
              <Sidebar onNavigate={() => setMobileNav(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMobileNav(true)} onSearch={() => setSearchOpen(true)} onShortcuts={() => setHelpOpen(true)} />
        <main ref={mainRef} className="flex-1 overflow-y-auto" id="main">
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }} className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </motion.div>
        </main>
      </div>
      <SearchModal open={searchOpen} onOpenChange={setSearchOpen} />
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent title="Keyboard shortcuts">
          <div className="space-y-4 text-sm">
            <Section title="Global">
              <Row k={<><Kbd>Ctrl</Kbd>/<Kbd>⌘</Kbd> <Kbd>K</Kbd></>} d="Open search" />
              <Row k={<Kbd>/</Kbd>} d="Open search" />
              <Row k={<Kbd>?</Kbd>} d="Show this help" />
            </Section>
            <Section title="Go to (press g, then…)">
              {NAV.map((n) => <Row key={n.to} k={<><Kbd>g</Kbd> <Kbd>{n.key}</Kbd></>} d={n.label} />)}
            </Section>
            <Section title="Flashcard review">
              <Row k={<Kbd>Space</Kbd>} d="Reveal answer" />
              <Row k={<><Kbd>1</Kbd>–<Kbd>4</Kbd></>} d="Again / Hard / Good / Easy" />
            </Section>
            <Section title="Editor">
              <Row k={<><Kbd>Ctrl</Kbd> <Kbd>Enter</Kbd></>} d="Run code / run tests" />
            </Section>
            <Section title="Lessons">
              <Row k={<><Kbd>Alt</Kbd> <Kbd>←</Kbd> / <Kbd>→</Kbd></>} d="Previous / next lesson" />
            </Section>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-wide text-muted">{title}</p>
      <div className="space-y-1">{children}</div>
    </div>
  )
}
function Row({ k, d }: { k: React.ReactNode; d: string }) {
  return <div className="flex items-center justify-between gap-4"><span>{d}</span><span className="flex items-center gap-1">{k}</span></div>
}
