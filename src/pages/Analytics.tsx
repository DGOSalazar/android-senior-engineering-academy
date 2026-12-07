import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Lightbulb, ArrowRight } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { allMastery, cardStats, interviewReadiness, recommendations, retentionSeries, streak, weeklyStudy, weakConcepts, MASTERY_LEVELS } from '@/lib/analytics'
import { Card, CardHeader, Empty, PageHeader, Progress, Ring, Stat } from '@/components/ui'
import { MasteryBadge } from '@/components/MasteryBadge'
import { SimpleBars, SimpleLine } from '@/components/charts'
import { formatDuration, pct } from '@/lib/utils'
import { interviewQuestions } from '@/content'

export default function Analytics() {
  const data = useStore()
  const mastery = useMemo(() => allMastery(data), [data])
  const readiness = interviewReadiness(data, mastery)
  const recs = recommendations(data, mastery)
  const cs = cardStats(data)
  const st = streak(data)
  const week = weeklyStudy(data)
  const totalStudy = Object.values(data.studySeconds).reduce((a, b) => a + b, 0)
  const answered = interviewQuestions.filter((q) => data.questions[q.id]?.length)
  const correctRate = answered.length ? answered.filter((q) => data.questions[q.id].at(-1)!.result === 'correct').length / answered.length : null
  const weak = weakConcepts(data)

  return (
    <div className="space-y-5">
      <PageHeader icon={<BarChart3 className="text-primary" size={22} />} title="Analytics"
        subtitle="Mastery per module is a weighted blend: lessons completed 40%, assessments (quiz best + latest interview answers) 30%, flashcard maturity 15%, challenges solved 15% (redistributed when a module has no challenges)." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        <Stat label="Interview readiness" value={pct(readiness)} />
        <Stat label="Total study time" value={formatDuration(totalStudy)} />
        <Stat label="Current streak" value={`${st.current}d`} hint={`Best ${st.best}d`} />
        <Stat label="Questions answered" value={answered.length} hint={correctRate === null ? '—' : `${pct(correctRate)} correct (latest)`} />
        <Stat label="Cards reviewed" value={cs.seen} hint={`${cs.learned} learned`} />
        <Stat label="Simulations" value={data.simulations.length} hint={data.simulations[0] ? `Last ${data.simulations[0].correct}/${data.simulations[0].total}` : undefined} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Mastery by module" />
          <div className="overflow-x-auto px-5 pb-5">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wide text-muted"><th className="py-2">Module</th><th>Level</th><th className="w-40">Mastery</th><th>Lessons</th><th>Assess.</th><th>Cards</th><th>Challenges</th></tr></thead>
              <tbody>
                {mastery.map((m) => (
                  <tr key={m.moduleId} className="border-t border-border">
                    <td className="py-2 pr-3"><Link to={`/module/${m.moduleId}`} className="hover:text-primary">{m.title}</Link></td>
                    <td className="pr-3"><MasteryBadge level={m.level} /></td>
                    <td className="pr-3"><div className="flex items-center gap-2"><Progress value={m.score} /><span className="w-9 text-right text-xs tabular-nums">{Math.round(m.score * 100)}%</span></div></td>
                    <td className="pr-3 text-xs tabular-nums">{m.parts.lessons.done}/{m.parts.lessons.total}</td>
                    <td className="pr-3 text-xs tabular-nums">{m.parts.assessment.score === null ? '—' : pct(m.parts.assessment.score)}</td>
                    <td className="pr-3 text-xs tabular-nums">{m.parts.flashcards.seen}/{m.parts.flashcards.total}</td>
                    <td className="text-xs tabular-nums">{m.parts.challenges.total ? `${m.parts.challenges.solved}/${m.parts.challenges.total}` : 'n/a'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[11px] text-muted">Levels: {MASTERY_LEVELS.join(' → ')} (thresholds 30%, 55%, 80%; any activity moves a module out of Not Started).</p>
          </div>
        </Card>
        <Card>
          <CardHeader title="Recommendations" icon={<Lightbulb size={15} className="text-warning" />} subtitle="Generated from your activity" />
          <div className="space-y-2 px-5 pb-5">
            {recs.length === 0 && <p className="text-sm text-muted">Start a lesson to get recommendations.</p>}
            {recs.map((r) => (
              <Link key={r.title} to={r.href} className="block rounded-lg border border-border p-3 hover:border-primary/50">
                <div className="flex items-center justify-between gap-2 text-sm font-medium">{r.title}<ArrowRight size={13} className="shrink-0 text-muted" /></div>
                <div className="mt-0.5 text-xs text-muted">{r.reason}</div>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Readiness" />
          <div className="flex justify-center pb-5"><Ring value={readiness} size={140} stroke={12} /></div>
        </Card>
        <Card>
          <CardHeader title="Study minutes (7 days)" />
          <div className="px-3 pb-3"><SimpleBars data={week} x="label" y="minutes" unit=" min" height={170} /></div>
        </Card>
        <Card>
          <CardHeader title="Weekly recall rate" subtitle="Share of repeat reviews not graded Again" />
          <div className="px-3 pb-3"><SimpleLine data={retentionSeries(data)} x="week" y="retention" unit="%" height={170} domain={[0, 100]} /></div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Concepts to revisit" subtitle="Interview concepts whose latest answer was partial or missed" />
        <div className="px-5 pb-5">
          {weak.length === 0 ? <Empty title="Nothing flagged">Answer interview questions to surface weak concepts.</Empty> : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {weak.map((w) => (
                <Link key={`${w.moduleId}-${w.concept}`} to={w.lessonId ? `/lesson/${w.lessonId}` : `/interview?module=${w.moduleId}`} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:border-primary/50">
                  <span className="truncate">{w.concept}</span><span className="text-xs text-error">{w.misses} miss{w.misses > 1 ? 'es' : ''}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
