import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, BookOpen, Clock, Layers, MessagesSquare, Shapes, Swords } from 'lucide-react'
import { moduleById, interviewQuestions, challenges, flashcards, visualCards } from '@/content'
import type { ModuleId } from '@/content/types'
import { useStore } from '@/store/useStore'
import { moduleMastery } from '@/lib/analytics'
import { Badge, Button, Card, CardHeader, Progress, difficultyTone } from '@/components/ui'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { MasteryBadge } from '@/components/MasteryBadge'
import { LessonStatusIcon } from '@/components/LessonStatusIcon'
import { NotFound } from '@/components/NotFound'
import { pct } from '@/lib/utils'

export default function ModulePage() {
  const { moduleId } = useParams()
  const m = moduleById[moduleId as ModuleId]
  const data = useStore()
  const visit = useStore((s) => s.visit)
  const mm = useMemo(() => (m ? moduleMastery(data, m.id) : null), [data, m])
  useEffect(() => { if (m) visit(`module:${m.id}`, `Module: ${m.title}`, `/module/${m.id}`) }, [m, visit])
  if (!m || !mm) return <NotFound what="Module" />

  const qs = interviewQuestions.filter((q) => q.moduleId === m.id)
  const cs = challenges.filter((c) => c.moduleId === m.id)
  const fc = flashcards.filter((c) => c.moduleId === m.id)
  const vc = visualCards.filter((c) => c.moduleId === m.id)
  const next = m.lessons.find((l) => data.lessons[l.id]?.status !== 'completed')

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: 'Learning Path', to: '/path' }, { label: `Module ${m.number}` }]} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="primary">Module {m.number}</Badge>
            <Badge tone={difficultyTone(m.difficulty)}>{m.difficulty}</Badge>
            <Badge tone="muted"><Clock size={10} /> ~{m.estimatedHours}h</Badge>
            <MasteryBadge level={mm.level} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{m.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{m.description}</p>
        </div>
        {next && <Link to={`/lesson/${next.id}`}><Button variant="primary"><BookOpen size={15} /> {data.lessons[next.id] ? 'Continue' : 'Start'}: lesson {m.lessons.indexOf(next) + 1} <ArrowRight size={14} /></Button></Link>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Part label="Lessons" value={`${mm.parts.lessons.done}/${mm.parts.lessons.total}`} score={mm.parts.lessons.score} />
        <Part label="Assessment" value={mm.parts.assessment.score === null ? '—' : pct(mm.parts.assessment.score)} score={mm.parts.assessment.score ?? 0} hint={`${mm.parts.assessment.quizzes} quizzes · ${mm.parts.assessment.answered} questions`} />
        <Part label="Flashcards" value={`${mm.parts.flashcards.seen}/${mm.parts.flashcards.total} seen`} score={mm.parts.flashcards.score} />
        <Part label="Challenges" value={mm.parts.challenges.total ? `${mm.parts.challenges.solved}/${mm.parts.challenges.total}` : 'n/a'} score={mm.parts.challenges.score ?? 0} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Lessons" />
          <ol className="px-3 pb-3">
            {m.lessons.map((l, i) => (
              <li key={l.id}>
                <Link to={`/lesson/${l.id}`} className="flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-card-2">
                  <LessonStatusIcon lessonId={l.id} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{i + 1}. {l.title}</div>
                    <div className="mt-0.5 text-xs text-muted">{l.subtopics.join(' · ')}</div>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted">{l.minutes} min</span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardHeader title="Practice this module" />
            <div className="grid gap-2 px-5 pb-5">
              <Link to={`/interview?module=${m.id}`}><Button className="w-full justify-start"><MessagesSquare size={14} /> {qs.length} interview questions</Button></Link>
              <Link to={`/flashcards?module=${m.id}`}><Button className="w-full justify-start"><Layers size={14} /> {fc.length} flashcards</Button></Link>
              {cs.length > 0 && <Link to={`/challenges?module=${m.id}`}><Button className="w-full justify-start"><Swords size={14} /> {cs.length} coding challenges</Button></Link>}
              {vc.length > 0 && <Link to={`/visual?module=${m.id}`}><Button className="w-full justify-start"><Shapes size={14} /> {vc.length} visual cards</Button></Link>}
            </div>
          </Card>
          <Card>
            <CardHeader title="Full syllabus" subtitle="Every topic covered across this module's lessons" />
            <ul className="flex flex-wrap gap-1.5 px-5 pb-5">{m.syllabus.map((s) => <li key={s}><Badge>{s}</Badge></li>)}</ul>
          </Card>
        </div>
      </div>
    </div>
  )
}

function Part({ label, value, score, hint }: { label: string; value: string; score: number; hint?: string }) {
  return (
    <Card className="p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
      <Progress value={score} className="mt-2" />
      {hint && <div className="mt-1.5 text-[11px] text-muted">{hint}</div>}
    </Card>
  )
}
