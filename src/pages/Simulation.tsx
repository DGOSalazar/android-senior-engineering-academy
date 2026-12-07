import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Timer, Play, Flag, Trophy, RotateCcw, BookOpen, ArrowRight, History } from 'lucide-react'
import { interviewQuestions, modules, moduleById, lessonById, questionById } from '@/content'
import type { InterviewLevel, ModuleId } from '@/content/types'
import { useStore, type AnswerResult } from '@/store/useStore'
import { Badge, Button, Card, CardHeader, Empty, PageHeader, Progress, Select } from '@/components/ui'
import { QuestionView } from '@/components/QuestionView'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { cn, relativeTime, shuffle } from '@/lib/utils'

interface Config { count: number; minutes: number; modules: ModuleId[]; levels: InterviewLevel[] }
interface Session { ids: string[]; index: number; results: Record<string, AnswerResult>; startedAt: number; deadline: number | null; finished: boolean; durationSec?: number }

const LEVELS: InterviewLevel[] = ['Junior', 'Mid-level', 'Senior', 'Expert']

export default function Simulation() {
  const sims = useStore((s) => s.simulations)
  const { answerQuestion, saveSimulation } = useStore.getState()
  const [config, setConfig] = useState<Config>({ count: 8, minutes: 20, modules: [], levels: ['Mid-level', 'Senior', 'Expert'] })
  const [session, setSession] = useState<Session | null>(null)
  const [now, setNow] = useState(Date.now())

  const pool = useMemo(() => interviewQuestions.filter((q) => (config.modules.length === 0 || config.modules.includes(q.moduleId)) && (config.levels.length === 0 || config.levels.includes(q.level))), [config])

  const start = () => {
    const ids = shuffle(pool).slice(0, config.count).map((q) => q.id)
    const t = Date.now()
    setSession({ ids, index: 0, results: {}, startedAt: t, deadline: config.minutes > 0 ? t + config.minutes * 60_000 : null, finished: false })
  }

  const sessionRef = useRef<Session | null>(null)
  sessionRef.current = session
  // Side effects (saving) happen outside the state updater so StrictMode can't run them twice.
  const finish = useCallback(() => {
    const s = sessionRef.current
    if (!s || s.finished) return
    const results = { ...s.results }
    for (const id of s.ids) if (!results[id]) results[id] = 'incorrect' // unanswered counts as missed
    const durationSec = Math.round((Date.now() - s.startedAt) / 1000)
    const vals = Object.values(results)
    const done = { ...s, results, finished: true, durationSec }
    sessionRef.current = done
    setSession(done)
    saveSimulation({ total: s.ids.length, correct: vals.filter((v) => v === 'correct').length, partial: vals.filter((v) => v === 'partial').length, durationSec, questionIds: s.ids, results })
  }, [saveSimulation])

  useEffect(() => {
    if (!session || session.finished || !session.deadline) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [session])
  useEffect(() => {
    if (session && !session.finished && session.deadline && now >= session.deadline) finish()
  }, [now, session, finish])

  if (session?.finished) return <Results session={session} onRestart={() => setSession(null)} />

  if (session) {
    const q = questionById[session.ids[session.index]]
    const remaining = session.deadline ? Math.max(0, session.deadline - now) : null
    const answered = session.results[q.id]
    return (
      <div className="mx-auto max-w-4xl">
        <div className="sticky top-14 z-20 -mx-2 mb-4 flex flex-wrap items-center gap-3 rounded-b-lg border-b border-border bg-bg/90 px-2 py-3 backdrop-blur">
          <Badge tone="primary">Question {session.index + 1} / {session.ids.length}</Badge>
          <Progress value={Object.keys(session.results).length / session.ids.length} className="max-w-48" />
          {remaining !== null && (
            <span className={cn('flex items-center gap-1 font-mono text-sm tabular-nums', remaining < 60_000 ? 'text-error' : remaining < 180_000 ? 'text-warning' : 'text-fg')}>
              <Timer size={14} /> {fmt(remaining)}
            </span>
          )}
          <Button size="sm" variant="danger" className="ml-auto" onClick={finish}><Flag size={13} /> Finish now</Button>
        </div>
        <Card className="p-6">
          <QuestionView compact q={q} graded={answered}
            onGraded={(r, a) => {
              answerQuestion(q.id, r, 'simulation', q.moduleId, a)
              setSession((s) => (s ? { ...s, results: { ...s.results, [q.id]: r } } : s))
            }} />
        </Card>
        <div className="mt-4 flex justify-between">
          <Button disabled={session.index === 0} onClick={() => setSession({ ...session, index: session.index - 1 })}>Previous</Button>
          {session.index < session.ids.length - 1
            ? <Button variant={answered ? 'primary' : 'secondary'} onClick={() => setSession({ ...session, index: session.index + 1 })}>{answered ? 'Next question' : 'Skip'} <ArrowRight size={14} /></Button>
            : <Button variant="primary" onClick={finish}>See results</Button>}
        </div>
      </div>
    )
  }

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Interview Prep', to: '/interview' }, { label: 'Simulation' }]} />
      <PageHeader icon={<Timer className="text-primary" size={22} />} title="Interview Simulation"
        subtitle="Random questions, a countdown and hidden answers. Answer each before revealing, grade yourself, and get a breakdown of weak areas at the end." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Configure" />
          <div className="space-y-5 px-5 pb-5">
            <div className="flex flex-wrap gap-4">
              <Select label="Questions" value={String(config.count)} onChange={(v) => setConfig({ ...config, count: Number(v) })} options={[5, 8, 10, 15, 20].map((n) => ({ value: String(n), label: `${n} questions` }))} />
              <Select label="Time limit" value={String(config.minutes)} onChange={(v) => setConfig({ ...config, minutes: Number(v) })} options={[0, 10, 20, 30, 45, 60].map((n) => ({ value: String(n), label: n ? `${n} minutes` : 'No time limit' }))} />
            </div>
            <div>
              <p className="mb-2 text-xs text-muted">Categories (none selected = all)</p>
              <div className="flex flex-wrap gap-1.5">
                {modules.map((m) => (
                  <button key={m.id} onClick={() => setConfig({ ...config, modules: toggle(config.modules, m.id) })}
                    className={cn('rounded-md border px-2 py-1 text-xs cursor-pointer', config.modules.includes(m.id) ? 'border-primary/50 bg-primary/15 text-primary' : 'border-border text-muted hover:text-fg')}>{m.title}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs text-muted">Seniority levels</p>
              <div className="flex flex-wrap gap-1.5">
                {LEVELS.map((l) => (
                  <button key={l} onClick={() => setConfig({ ...config, levels: toggle(config.levels, l) })}
                    className={cn('rounded-md border px-2 py-1 text-xs cursor-pointer', config.levels.includes(l) ? 'border-primary/50 bg-primary/15 text-primary' : 'border-border text-muted hover:text-fg')}>{l}</button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="primary" size="lg" disabled={pool.length === 0} onClick={start}><Play size={15} /> Start simulation</Button>
              <span className="text-xs text-muted">{pool.length} questions match · {Math.min(config.count, pool.length)} will be drawn</span>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Past simulations" icon={<History size={14} />} />
          <div className="space-y-2 px-5 pb-5">
            {sims.length === 0 && <p className="text-sm text-muted">No simulations yet.</p>}
            {sims.slice(0, 8).map((s) => (
              <div key={s.id} className="flex items-center justify-between text-sm">
                <span>{s.correct}/{s.total} correct{s.partial ? ` · ${s.partial} partial` : ''}</span>
                <span className="text-xs text-muted">{relativeTime(s.at)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

function Results({ session, onRestart }: { session: Session; onRestart: () => void }) {
  const total = session.ids.length
  const vals = session.ids.map((id) => session.results[id])
  const correct = vals.filter((v) => v === 'correct').length
  const partial = vals.filter((v) => v === 'partial').length
  const score = (correct + partial * 0.5) / total
  const byModule: Record<string, { total: number; score: number }> = {}
  for (const id of session.ids) {
    const q = questionById[id]
    byModule[q.moduleId] ??= { total: 0, score: 0 }
    byModule[q.moduleId].total++
    byModule[q.moduleId].score += session.results[id] === 'correct' ? 1 : session.results[id] === 'partial' ? 0.5 : 0
  }
  const missed = session.ids.map((id) => questionById[id]).filter((q) => session.results[q.id] !== 'correct')
  const lessons = [...new Set(missed.map((q) => q.lessonId).filter((x): x is string => !!x && !!lessonById[x]))]

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Card className="p-6 text-center">
        <Trophy size={32} className={cn('mx-auto', score >= 0.8 ? 'text-success' : score >= 0.5 ? 'text-warning' : 'text-error')} />
        <h1 className="mt-2 text-2xl font-semibold">{Math.round(score * 100)}% score</h1>
        <p className="mt-1 text-sm text-muted">{correct} correct · {partial} partial · {total - correct - partial} missed · {Math.round((session.durationSec ?? 0) / 60)} min</p>
        <p className="mt-2 text-sm">{score >= 0.8 ? 'Strong performance — this would read as senior-level.' : score >= 0.5 ? 'Solid base with gaps — target the areas below.' : 'Plenty of room to grow — revisit the lessons below before the next round.'}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="primary" onClick={onRestart}><RotateCcw size={14} /> New simulation</Button>
          <Link to="/analytics"><Button>Open analytics</Button></Link>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title="By category" />
          <div className="space-y-3 px-5 pb-5">
            {Object.entries(byModule).sort((a, b) => a[1].score / a[1].total - b[1].score / b[1].total).map(([m, v]) => (
              <div key={m}>
                <div className="mb-1 flex justify-between text-sm"><span>{moduleById[m as ModuleId].title}</span><span className="text-muted">{v.score}/{v.total}</span></div>
                <Progress value={v.score / v.total} tone={v.score / v.total >= 0.8 ? 'success' : v.score / v.total >= 0.5 ? 'warning' : 'error'} />
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Recommended lessons" icon={<BookOpen size={14} />} />
          <div className="space-y-1 px-5 pb-5">
            {lessons.length === 0 && <p className="text-sm text-muted">{missed.length ? 'Review the missed questions below.' : 'Nothing to revisit — great job.'}</p>}
            {lessons.map((l) => <Link key={l} to={`/lesson/${l}`} className="block rounded px-2 py-1.5 text-sm hover:bg-card-2">{lessonById[l].title}</Link>)}
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title="Question review" />
        {missed.length === 0 ? <div className="px-5 pb-5"><Empty title="All correct" /></div> : (
          <div className="divide-y divide-border">
            {session.ids.map((id) => {
              const q = questionById[id]
              const r = session.results[id]
              return (
                <Link key={id} to={`/interview?q=${id}`} className="flex items-center gap-3 px-5 py-2.5 text-sm hover:bg-card-2">
                  <Badge tone={r === 'correct' ? 'success' : r === 'partial' ? 'warning' : 'error'}>{r}</Badge>
                  <span className="flex-1 truncate">{q.question.replace(/[`*]/g, '')}</span>
                  <span className="text-xs text-muted">{q.concept}</span>
                </Link>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}

function fmt(ms: number) {
  const s = Math.ceil(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
