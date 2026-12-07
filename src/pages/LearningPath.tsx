import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Clock, Route, ListChecks, MessagesSquare, Swords, Layers, ArrowRight } from 'lucide-react'
import { modules, interviewQuestions, challenges, flashcards } from '@/content'
import { useStore } from '@/store/useStore'
import { allMastery } from '@/lib/analytics'
import { Badge, Button, Card, PageHeader, Progress, difficultyTone } from '@/components/ui'
import { MasteryBadge } from '@/components/MasteryBadge'
import { LessonStatusIcon } from '@/components/LessonStatusIcon'
import { cn } from '@/lib/utils'

export default function LearningPath() {
  const data = useStore()
  const mastery = useMemo(() => allMastery(data), [data])
  const location = useLocation()
  const [open, setOpen] = useState<string[]>(() => (location.hash ? [location.hash.slice(1)] : []))

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1)
      setOpen((o) => (o.includes(id) ? o : [...o, id]))
      setTimeout(() => document.getElementById(`mod-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    }
  }, [location.hash])

  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
  const totalHours = modules.reduce((a, m) => a + m.estimatedHours, 0)

  return (
    <div>
      <PageHeader
        icon={<Route className="text-primary" size={22} />}
        title="Learning Path"
        subtitle={`12 modules · ${modules.reduce((a, m) => a + m.lessons.length, 0)} lessons · ~${totalHours} hours. Work top to bottom, or jump to the areas your analytics flag as weak.`}
        actions={<>
          <Button size="sm" onClick={() => setOpen(modules.map((m) => m.id))}>Expand all</Button>
          <Button size="sm" onClick={() => setOpen([])}>Collapse all</Button>
        </>}
      />
      <div className="relative space-y-3">
        {modules.map((m, i) => {
          const mm = mastery[i]
          const isOpen = open.includes(m.id)
          const qCount = interviewQuestions.filter((q) => q.moduleId === m.id).length
          const cCount = challenges.filter((c) => c.moduleId === m.id).length
          const fCount = flashcards.filter((c) => c.moduleId === m.id).length
          return (
            <Card key={m.id} id={`mod-${m.id}`} className={cn('scroll-mt-20 transition-colors', isOpen && 'border-primary/40')}>
              <button onClick={() => toggle(m.id)} className="flex w-full items-center gap-4 p-4 text-left cursor-pointer" aria-expanded={isOpen}>
                <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold',
                  mm.parts.lessons.done === mm.parts.lessons.total ? 'bg-success/15 text-success' : 'bg-primary/12 text-primary')}>
                  {String(m.number).padStart(2, '0')}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{m.title}</span>
                    <Badge tone={difficultyTone(m.difficulty)}>{m.difficulty}</Badge>
                    <MasteryBadge level={mm.level} />
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">{m.short}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <Progress value={mm.parts.lessons.score} className="max-w-xs" tone={mm.parts.lessons.score === 1 ? 'success' : 'primary'} />
                    <span className="shrink-0 text-[11px] text-muted">{mm.parts.lessons.done}/{mm.parts.lessons.total} lessons</span>
                    <span className="hidden shrink-0 items-center gap-1 text-[11px] text-muted sm:flex"><Clock size={11} /> ~{m.estimatedHours}h</span>
                  </div>
                </div>
                <ChevronDown size={18} className={cn('shrink-0 text-muted transition-transform', isOpen && 'rotate-180')} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                    <div className="grid gap-5 border-t border-border p-5 lg:grid-cols-5">
                      <div className="space-y-4 lg:col-span-3">
                        <p className="text-sm leading-relaxed text-muted">{m.description}</p>
                        <div>
                          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Lessons</h4>
                          <ol className="space-y-1">
                            {m.lessons.map((l, idx) => (
                              <li key={l.id}>
                                <Link to={`/lesson/${l.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-card-2">
                                  <LessonStatusIcon lessonId={l.id} />
                                  <span className="w-5 text-xs text-muted">{idx + 1}.</span>
                                  <span className="flex-1 text-sm">{l.title}</span>
                                  {data.lessons[l.id]?.quizBest !== undefined && <Badge tone="primary">quiz {Math.round((data.lessons[l.id].quizBest ?? 0) * 100)}%</Badge>}
                                  <span className="text-[11px] text-muted">{l.minutes} min</span>
                                </Link>
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>
                      <div className="space-y-4 lg:col-span-2">
                        <div>
                          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><ListChecks size={13} /> Objectives</h4>
                          <ul className="space-y-1 text-sm">{m.objectives.map((o) => <li key={o} className="flex gap-2"><span className="text-primary">›</span>{o}</li>)}</ul>
                        </div>
                        <div>
                          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Practical exercises</h4>
                          <ul className="space-y-1 text-sm text-muted">{m.exercises.map((o) => <li key={o}>• {o}</li>)}</ul>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Link to={`/interview?module=${m.id}`}><Button size="sm"><MessagesSquare size={13} /> {qCount} interview Qs</Button></Link>
                          <Link to={`/flashcards?module=${m.id}`}><Button size="sm"><Layers size={13} /> {fCount} flashcards</Button></Link>
                          {cCount > 0 && <Link to={`/challenges?module=${m.id}`}><Button size="sm"><Swords size={13} /> {cCount} challenges</Button></Link>}
                        </div>
                        <Link to={`/module/${m.id}`}><Button variant="primary" size="sm">Module overview <ArrowRight size={13} /></Button></Link>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
