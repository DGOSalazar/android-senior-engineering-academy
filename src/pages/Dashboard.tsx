import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BookOpen, CalendarClock, CheckCircle2, Flame, Layers, Swords, Target, TrendingDown, Activity as ActivityIcon, Clock,
} from 'lucide-react'
import { useStore } from '@/store/useStore'
import { allLessons, challenges, moduleById } from '@/content'
import {
  allMastery, cardStats, interviewReadiness, recommendedLesson, retentionSeries, streak, upcomingReviews, weeklyStudy, weakConcepts, levelFor,
} from '@/lib/analytics'
import { Badge, Button, Card, CardHeader, Empty, Progress, Ring, Stat } from '@/components/ui'
import { HBars, SimpleBars, SimpleLine } from '@/components/charts'
import { MasteryBadge } from '@/components/MasteryBadge'
import { formatDuration, pct, relativeTime } from '@/lib/utils'

export default function Dashboard() {
  const data = useStore()
  const mastery = useMemo(() => allMastery(data), [data])
  const readiness = interviewReadiness(data, mastery)
  const st = streak(data)
  const cs = cardStats(data)
  const done = Object.values(data.lessons).filter((l) => l.status === 'completed').length
  const solved = Object.values(data.challenges).filter((c) => c.solved).length
  const next = recommendedLesson(data)
  const nextProgress = next ? data.lessons[next.id] : undefined
  const week = weeklyStudy(data)
  const weekTotal = week.reduce((a, d) => a + d.minutes, 0)
  const retention = retentionSeries(data)
  const upcoming = upcomingReviews(data)
  const weakModules = mastery.filter((m) => m.hasActivity).sort((a, b) => a.score - b.score).slice(0, 3)
  const weak = weakConcepts(data).slice(0, 4)
  const hasAnyActivity = data.activity.length > 0
  const readyLevel = levelFor(readiness, hasAnyActivity)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{greeting()}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{hasAnyActivity ? 'Welcome back — keep the momentum.' : 'Welcome to your Senior Android prep.'}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {hasAnyActivity
              ? 'Everything below is computed from your own activity in this browser.'
              : '12 modules, from Kotlin internals to system design and leadership. Start with the first lesson — your progress, streak and analytics will build up as you go.'}
          </p>
        </div>
        {next && (
          <Link to={`/lesson/${next.id}`}>
            <Button variant="primary" size="lg"><BookOpen size={16} /> {hasAnyActivity ? 'Continue learning' : 'Start learning'} <ArrowRight size={15} /></Button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Overall progress" value={pct(done / allLessons.length)} hint={`${done} of ${allLessons.length} lessons`} icon={<Target size={14} />} />
        <Stat label="Study streak" value={<span className="flex items-center gap-1.5">{st.current}<Flame size={20} className={st.current ? 'text-warning' : 'text-muted'} /></span>} hint={st.activeToday ? 'Studied today' : st.current ? 'Study today to keep it' : `Best: ${st.best} day${st.best === 1 ? '' : 's'}`} />
        <Stat label="Lessons completed" value={done} hint={`${Object.values(data.lessons).filter((l) => l.status === 'in-progress').length} in progress`} icon={<CheckCircle2 size={14} />} />
        <Stat label="Challenges solved" value={`${solved}/${challenges.length}`} hint={`${Object.values(data.challenges).filter((c) => c.solved && c.verified).length} verified by tests`} icon={<Swords size={14} />} />
        <Stat label="Flashcards due" value={cs.due.length} hint={`${cs.newAvailable} new available today`} icon={<Layers size={14} />} />
        <Stat label="Study time (7d)" value={formatDuration(weekTotal * 60)} hint="Active time only" icon={<Clock size={14} />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Continue learning" icon={<BookOpen size={15} className="text-primary" />} />
          <div className="px-5 pb-5">
            {next ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card-2/50 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    Module {moduleById[next.moduleId].number} · {moduleById[next.moduleId].title}
                    {nextProgress?.status === 'in-progress' && <Badge tone="warning">in progress</Badge>}
                  </div>
                  <div className="mt-1 text-base font-semibold">{next.title}</div>
                  <div className="mt-1 text-xs text-muted">{next.minutes} min · {next.subtopics.slice(0, 4).join(' · ')}</div>
                </div>
                <Link to={`/lesson/${next.id}`}><Button variant="primary">Open lesson <ArrowRight size={14} /></Button></Link>
              </div>
            ) : (
              <Empty title="Curriculum complete 🎉">You finished every lesson. Keep your knowledge fresh with flashcards and simulations.</Empty>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <QuickLink to="/flashcards" icon={<Layers size={15} />} title="Review flashcards" sub={cs.due.length ? `${cs.due.length} due now` : `${cs.newAvailable} new cards`} />
              <QuickLink to="/interview/simulation" icon={<Target size={15} />} title="Interview simulation" sub={data.simulations[0] ? `Last: ${data.simulations[0].correct}/${data.simulations[0].total}` : 'Not tried yet'} />
              <QuickLink to="/challenges" icon={<Swords size={15} />} title="Coding challenge" sub={`${challenges.length - solved} unsolved`} />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Interview readiness" icon={<Target size={15} className="text-primary" />} subtitle="Weighted mastery across modules (core modules ×2)" />
          <div className="flex flex-col items-center gap-3 px-5 pb-5">
            <Ring value={readiness} size={120} stroke={10} label={<><span className="text-2xl font-semibold">{Math.round(readiness * 100)}%</span><span className="text-[10px] text-muted">readiness</span></>} />
            <MasteryBadge level={readyLevel} />
            <div className="w-full space-y-1 text-xs">
              {(['Interview Ready', 'Proficient', 'Practicing', 'Learning', 'Not Started'] as const).map((l) => (
                <div key={l} className="flex justify-between text-muted"><span>{l}</span><span className="text-fg">{mastery.filter((m) => m.level === l).length} modules</span></div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Progress by module" subtitle="Mastery blends lessons, quizzes & interview answers, flashcards and challenges" />
          <div className="px-3 pb-4">
            <HBars data={mastery.map((m) => ({ name: m.title.length > 24 ? `${m.title.slice(0, 23)}…` : m.title, value: Math.round(m.score * 100) }))} />
          </div>
        </Card>
        <div className="grid gap-4">
          <Card>
            <CardHeader title="Weekly study time" subtitle={`${formatDuration(weekTotal * 60)} in the last 7 days`} />
            <div className="px-3 pb-3"><SimpleBars data={week} x="label" y="minutes" unit=" min" height={150} /></div>
          </Card>
          <Card>
            <CardHeader title="Flashcard retention" subtitle={cs.retention30 === null ? 'Review cards on later days to measure recall' : `${pct(cs.retention30)} recall over the last 30 days`} />
            <div className="px-3 pb-3"><SimpleLine data={retention} x="week" y="retention" unit="%" height={150} domain={[0, 100]} /></div>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Weakest areas" icon={<TrendingDown size={15} className="text-error" />} />
          <div className="space-y-3 px-5 pb-5">
            {weakModules.length === 0 && weak.length === 0 && <p className="text-sm text-muted">No data yet. Weak areas appear once you answer questions, take quizzes or review cards.</p>}
            {weakModules.map((m) => (
              <Link key={m.moduleId} to={`/module/${m.moduleId}`} className="block rounded-lg p-2 -m-2 hover:bg-card-2">
                <div className="mb-1 flex items-center justify-between text-sm"><span>{m.title}</span><MasteryBadge level={m.level} /></div>
                <Progress value={m.score} tone={m.score < 0.3 ? 'error' : 'warning'} />
              </Link>
            ))}
            {weak.length > 0 && (
              <div className="pt-2">
                <p className="mb-1 text-[11px] uppercase tracking-wide text-muted">Missed interview concepts</p>
                {weak.map((w) => (
                  <Link key={w.concept} to={w.lessonId ? `/lesson/${w.lessonId}` : `/interview?module=${w.moduleId}`} className="flex justify-between py-1 text-sm hover:text-primary">
                    <span className="truncate">{w.concept}</span><span className="text-xs text-error">{w.misses}×</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Upcoming reviews" icon={<CalendarClock size={15} className="text-warning" />} subtitle="Cards scheduled by spaced repetition" />
          <div className="px-3 pb-3">
            {upcoming.every((u) => u.count === 0) && cs.seen === 0
              ? <p className="px-2 pb-3 text-sm text-muted">Review your first cards to build a schedule.</p>
              : <SimpleBars data={upcoming.map((u) => ({ ...u, label: u.day.slice(5) }))} x="label" y="count" height={170} color="var(--warning)" />}
          </div>
        </Card>
        <Card>
          <CardHeader title="Recent activity" icon={<ActivityIcon size={15} className="text-success" />} action={<Link to="/analytics" className="text-xs text-primary">Analytics</Link>} />
          <div className="max-h-72 space-y-0.5 overflow-y-auto px-3 pb-4">
            {data.activity.length === 0 && <p className="px-2 text-sm text-muted">Your study history will appear here.</p>}
            {data.activity.slice(0, 14).map((a) => {
              const inner = (
                <div className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-card-2">
                  <span className="truncate">{a.label}</span>
                  <span className="shrink-0 text-[11px] text-muted">{relativeTime(a.at)}</span>
                </div>
              )
              return a.href ? <Link key={a.id} to={a.href}>{inner}</Link> : <div key={a.id}>{inner}</div>
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}

function QuickLink({ to, icon, title, sub }: { to: string; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/50 hover:bg-card-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/12 text-primary">{icon}</div>
      <div className="min-w-0"><div className="text-sm font-medium">{title}</div><div className="truncate text-xs text-muted">{sub}</div></div>
    </Link>
  )
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}
