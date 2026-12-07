import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, CheckCircle2, ChevronDown, Clock, Code2, Eye, Lightbulb, NotebookPen, RotateCcw, Sparkles, Target,
} from 'lucide-react'
import { lessonById, moduleById, nextLesson, prevLesson, flashcards, visualCards, interviewQuestions } from '@/content'
import { useStore } from '@/store/useStore'
import { Badge, Button, Card, Textarea } from '@/components/ui'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { Markdown } from '@/components/Markdown'
import { CodeBlock } from '@/components/CodeBlock'
import { Mermaid } from '@/components/Mermaid'
import { Quiz } from '@/components/Quiz'
import { NotFound } from '@/components/NotFound'
import { cn } from '@/lib/utils'

const SECTIONS = [
  ['objectives', 'Learning objectives'], ['concept', 'Concept explanation'], ['why', 'Why it matters'], ['breakdown', 'Technical breakdown'],
  ['examples', 'Syntax & examples'], ['diagram', 'Visual diagram'], ['real-world', 'Real-world Android example'], ['mistakes', 'Common mistakes'],
  ['best-practices', 'Best practices'], ['senior', 'Senior engineer notes'], ['interview', 'Interview questions'], ['exercise', 'Practical exercise'],
  ['summary', 'Summary'], ['assessment', 'Final assessment'],
] as const

export default function LessonPage() {
  const { lessonId = '' } = useParams()
  const lesson = lessonById[lessonId]
  const navigate = useNavigate()
  const progress = useStore((s) => s.lessons[lessonId])
  const note = useStore((s) => s.notes[lessonId] ?? '')
  const bookmarked = useStore((s) => s.bookmarks.includes(`lesson:${lessonId}`))
  const { startLesson, completeLesson, reopenLesson, recordQuiz, setNote, toggleBookmark, visit } = useStore.getState()
  const [active, setActive] = useState<string>('objectives')

  useEffect(() => {
    if (!lesson) return
    startLesson(lesson.id, lesson.title, lesson.moduleId)
    visit(`lesson:${lesson.id}`, lesson.title, `/lesson/${lesson.id}`)
  }, [lesson, startLesson, visit])

  const prev = lesson ? prevLesson(lesson.id) : undefined
  const next = lesson ? nextLesson(lesson.id) : undefined

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey) return
      if (e.key === 'ArrowLeft' && prev) { e.preventDefault(); navigate(`/lesson/${prev.id}`) }
      if (e.key === 'ArrowRight' && next) { e.preventDefault(); navigate(`/lesson/${next.id}`) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prev, next, navigate])

  // Highlight the section currently in view in the table of contents.
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (vis) setActive(vis.target.id.replace('sec-', ''))
      },
      { rootMargin: '-80px 0px -65% 0px' },
    )
    document.querySelectorAll('[id^="sec-"]').forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [lessonId])

  const related = useMemo(() => {
    if (!lesson) return { cards: 0, visuals: [] as typeof visualCards, questions: 0 }
    return {
      cards: flashcards.filter((c) => c.lessonId === lesson.id).length,
      visuals: visualCards.filter((v) => v.lessonId === lesson.id),
      questions: interviewQuestions.filter((q) => q.lessonId === lesson.id).length,
    }
  }, [lesson])

  if (!lesson) return <NotFound what="Lesson" />
  const mod = moduleById[lesson.moduleId]
  const index = mod.lessons.findIndex((l) => l.id === lesson.id)
  const completed = progress?.status === 'completed'

  const has: Record<string, boolean> = {
    objectives: true, concept: true, why: true, breakdown: !!lesson.breakdown, examples: !!lesson.examples?.length, diagram: !!lesson.diagram,
    'real-world': !!lesson.realWorld, mistakes: !!lesson.mistakes?.length, 'best-practices': !!lesson.bestPractices?.length, senior: !!lesson.seniorNotes?.length,
    interview: !!lesson.interviewQA?.length, exercise: !!lesson.exercise, summary: true, assessment: !!lesson.quiz?.length,
  }
  const sections = SECTIONS.filter(([id]) => has[id])
  const num = (id: string) => sections.findIndex(([s]) => s === id) + 1

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_230px]">
      <article className="min-w-0 max-w-4xl">
        <Breadcrumbs items={[{ label: 'Learning Path', to: '/path' }, { label: `Module ${mod.number}: ${mod.title}`, to: `/module/${mod.id}` }, { label: `Lesson ${index + 1}` }]} />
        <header className="mb-6">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="primary">Lesson {index + 1} of {mod.lessons.length}</Badge>
            <Badge tone="muted"><Clock size={10} /> {lesson.minutes} min</Badge>
            {lesson.depth === 'core' && <Badge tone="muted" title="Condensed lesson: covers the essentials of each section">core</Badge>}
            {completed ? <Badge tone="success"><CheckCircle2 size={10} /> completed</Badge> : <Badge tone="warning">in progress</Badge>}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{lesson.title}</h1>
          <div className="mt-3 flex flex-wrap gap-1.5">{lesson.subtopics.map((s) => <Badge key={s}>{s}</Badge>)}</div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => toggleBookmark(`lesson:${lesson.id}`)} aria-pressed={bookmarked}>
              {bookmarked ? <BookmarkCheck size={14} className="text-primary" /> : <Bookmark size={14} />} {bookmarked ? 'Bookmarked' : 'Bookmark'}
            </Button>
            {related.cards > 0 && <Link to={`/flashcards?lesson=${lesson.id}`}><Button size="sm">{related.cards} flashcards</Button></Link>}
            {related.questions > 0 && <Link to={`/interview?lesson=${lesson.id}`}><Button size="sm">{related.questions} interview questions</Button></Link>}
            {related.visuals.map((v) => <Link key={v.id} to={`/visual/${v.id}`}><Button size="sm" variant="ghost">Visual: {v.title}</Button></Link>)}
          </div>
        </header>

        <div className="space-y-10">
          <Section id="objectives" n={num('objectives')} title="Learning objectives" icon={<Target size={16} />}>
            <ul className="space-y-2">{lesson.objectives.map((o) => <li key={o} className="flex gap-2.5 text-sm"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-primary" />{o}</li>)}</ul>
          </Section>

          <Section id="concept" n={num('concept')} title="Concept explanation"><Markdown>{lesson.concept}</Markdown></Section>
          <Section id="why" n={num('why')} title="Why it matters"><Markdown>{lesson.whyItMatters}</Markdown></Section>
          {lesson.breakdown && <Section id="breakdown" n={num('breakdown')} title="Technical breakdown"><Markdown>{lesson.breakdown}</Markdown></Section>}

          {lesson.examples?.length ? (
            <Section id="examples" n={num('examples')} title="Syntax & examples" icon={<Code2 size={16} />}>
              <div className="space-y-4">
                {lesson.examples.map((ex) => <CodeBlock key={ex.title} code={ex.code} title={ex.title} language={ex.language ?? 'kotlin'} runnable={ex.runnable ?? false} note={ex.note} />)}
              </div>
            </Section>
          ) : null}

          {lesson.diagram && (
            <Section id="diagram" n={num('diagram')} title="Visual diagram">
              <p className="mb-3 text-sm text-muted">{lesson.diagram.title}</p>
              <Mermaid chart={lesson.diagram.mermaid} />
            </Section>
          )}

          {lesson.realWorld && (
            <Section id="real-world" n={num('real-world')} title="Real-world Android example">
              <Markdown>{lesson.realWorld.description}</Markdown>
              {lesson.realWorld.code && <CodeBlock className="mt-4" code={lesson.realWorld.code.code} title={lesson.realWorld.code.title} language={lesson.realWorld.code.language ?? 'kotlin'} runnable={lesson.realWorld.code.runnable ?? false} note={lesson.realWorld.code.note} />}
            </Section>
          )}

          {lesson.mistakes?.length ? (
            <Section id="mistakes" n={num('mistakes')} title="Common mistakes" icon={<AlertTriangle size={16} className="text-error" />}>
              <ul className="space-y-2">{lesson.mistakes.map((m) => <li key={m} className="rounded-lg border border-error/25 bg-error/5 p-3 text-sm"><Markdown>{m}</Markdown></li>)}</ul>
            </Section>
          ) : null}

          {lesson.bestPractices?.length ? (
            <Section id="best-practices" n={num('best-practices')} title="Best practices" icon={<CheckCircle2 size={16} className="text-success" />}>
              <ul className="space-y-2">{lesson.bestPractices.map((m) => <li key={m} className="rounded-lg border border-success/25 bg-success/5 p-3 text-sm"><Markdown>{m}</Markdown></li>)}</ul>
            </Section>
          ) : null}

          {lesson.seniorNotes?.length ? (
            <Section id="senior" n={num('senior')} title="Senior engineer notes" icon={<Sparkles size={16} className="text-warning" />}>
              <div className="space-y-2">{lesson.seniorNotes.map((m) => <div key={m} className="rounded-lg border-l-2 border-warning bg-warning/5 p-3 text-sm"><Markdown>{m}</Markdown></div>)}</div>
            </Section>
          ) : null}

          {lesson.interviewQA?.length ? (
            <Section id="interview" n={num('interview')} title="Interview questions">
              <div className="space-y-2">{lesson.interviewQA.map((qa) => <RevealQA key={qa.q} q={qa.q} a={qa.a} />)}</div>
            </Section>
          ) : null}

          {lesson.exercise && <Section id="exercise" n={num('exercise')} title="Practical exercise" icon={<NotebookPen size={16} />}><Exercise exercise={lesson.exercise} title={lesson.title} /></Section>}

          <Section id="summary" n={num('summary')} title="Summary">
            <ul className="space-y-1.5">{lesson.summary.map((s) => <li key={s} className="flex gap-2 text-sm"><span className="text-primary">•</span><span><Markdown>{s}</Markdown></span></li>)}</ul>
          </Section>

          {lesson.quiz?.length ? (
            <Section id="assessment" n={num('assessment')} title="Final assessment">
              <Quiz key={lesson.id} questions={lesson.quiz} best={progress?.quizBest} onComplete={(score) => recordQuiz(lesson.id, score, lesson.title, lesson.moduleId)} />
            </Section>
          ) : null}

          <Card className="p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><NotebookPen size={15} /> My notes</h3>
            <Textarea rows={5} value={note} onChange={(e) => setNote(lesson.id, e.target.value)} placeholder="Write your own notes, analogies or questions. Saved automatically (Markdown supported)." />
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
            {prev ? <Link to={`/lesson/${prev.id}`}><Button><ArrowLeft size={14} /> {prev.title}</Button></Link> : <span />}
            <div className="flex gap-2">
              {completed ? (
                <Button onClick={() => reopenLesson(lesson.id)}><RotateCcw size={14} /> Mark as not completed</Button>
              ) : (
                <Button variant="success" onClick={() => completeLesson(lesson.id, lesson.title, lesson.moduleId)}><CheckCircle2 size={14} /> Mark lesson complete</Button>
              )}
              {next && <Link to={`/lesson/${next.id}`}><Button variant="primary">{next.title} <ArrowRight size={14} /></Button></Link>}
            </div>
          </div>
        </div>
      </article>

      <aside className="hidden xl:block">
        <div className="sticky top-20 space-y-1">
          <p className="mb-2 text-[11px] uppercase tracking-wide text-muted">On this page</p>
          {sections.map(([id, label], i) => (
            <a key={id} href={`#sec-${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth' }) }}
              className={cn('block rounded px-2 py-1 text-xs transition-colors', active === id ? 'bg-primary/12 text-fg' : 'text-muted hover:text-fg')}>
              {i + 1}. {label}
            </a>
          ))}
          <div className="pt-3">
            {completed ? <Badge tone="success">Completed</Badge> : (
              <Button size="sm" variant="success" className="w-full justify-center" onClick={() => completeLesson(lesson.id, lesson.title, lesson.moduleId)}>Mark complete</Button>
            )}
          </div>
        </div>
      </aside>
    </div>
  )
}

function Section({ id, n, title, icon, children }: { id: string; n: number; title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={`sec-${id}`} className="scroll-mt-20">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-card-2 text-[11px] text-muted">{n}</span>
        {icon}{title}
      </h2>
      {children}
    </section>
  )
}

function RevealQA({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-lg border border-border">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-3 p-3 text-left text-sm font-medium cursor-pointer" aria-expanded={open}>
        <span>{q}</span>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted">{open ? 'Hide' : 'Show answer'} <ChevronDown size={14} className={cn('transition-transform', open && 'rotate-180')} /></span>
      </button>
      {open && <div className="border-t border-border p-3 text-sm"><Markdown>{a}</Markdown></div>}
    </div>
  )
}

function Exercise({ exercise, title }: { exercise: NonNullable<import('@/content/types').Lesson['exercise']>; title: string }) {
  const [hints, setHints] = useState(0)
  const [showSolution, setShowSolution] = useState(false)
  const navigate = useNavigate()
  return (
    <div className="space-y-4">
      <Markdown>{exercise.prompt}</Markdown>
      {exercise.starterCode && (
        <>
          <CodeBlock code={exercise.starterCode} title="Starter code" playground={false} />
          <Button variant="primary" size="sm" onClick={() => navigate('/playground', { state: { code: exercise.starterCode, title: `Exercise: ${title}` } })}>
            <Code2 size={14} /> Solve in playground
          </Button>
        </>
      )}
      {exercise.hints?.length ? (
        <div className="space-y-2">
          {exercise.hints.slice(0, hints).map((h, i) => (
            <div key={i} className="flex gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm"><Lightbulb size={15} className="mt-0.5 shrink-0 text-warning" /><span><b>Hint {i + 1}:</b> {h}</span></div>
          ))}
          {hints < exercise.hints.length && <Button size="sm" onClick={() => setHints(hints + 1)}><Lightbulb size={13} /> Reveal hint {hints + 1} of {exercise.hints.length}</Button>}
        </div>
      ) : null}
      {exercise.solution && (
        showSolution
          ? <CodeBlock code={exercise.solution} title="Reference solution" />
          : <Button size="sm" variant="ghost" onClick={() => setShowSolution(true)}><Eye size={13} /> Show reference solution</Button>
      )}
    </div>
  )
}
