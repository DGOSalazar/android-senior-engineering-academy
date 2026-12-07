import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bookmark, BookmarkCheck, CheckCircle2, Circle, MessagesSquare, MinusCircle, Search, Timer, XCircle, ArrowLeft, ArrowRight } from 'lucide-react'
import { interviewQuestions, modules, moduleById, questionById, lessonById } from '@/content'
import type { InterviewLevel, InterviewType, ModuleId } from '@/content/types'
import { useStore, type AnswerResult } from '@/store/useStore'
import { Badge, Button, Card, Empty, Input, PageHeader, Select, difficultyTone } from '@/components/ui'
import { QuestionView, TYPE_LABEL } from '@/components/QuestionView'
import { Breadcrumbs } from '@/components/Breadcrumbs'

const LEVELS: InterviewLevel[] = ['Junior', 'Mid-level', 'Senior', 'Expert']

export default function Interview() {
  const [params, setParams] = useSearchParams()
  const qId = params.get('q')
  const history = useStore((s) => s.questions)
  const bookmarks = useStore((s) => s.bookmarks)
  const { answerQuestion, toggleBookmark, visit } = useStore.getState()
  const moduleId = (params.get('module') ?? 'all') as ModuleId | 'all'
  const lessonId = params.get('lesson')
  const [level, setLevel] = useState<InterviewLevel | 'all'>('all')
  const [type, setType] = useState<InterviewType | 'all'>('all')
  const [concept, setConcept] = useState('all')
  const [status, setStatus] = useState<'all' | 'new' | 'missed' | 'correct' | 'bookmarked'>('all')
  const [text, setText] = useState('')

  const setParam = (k: string, v: string | null) => { if (v === null || v === 'all') params.delete(k); else params.set(k, v); setParams(params) }

  const concepts = useMemo(() => [...new Set(interviewQuestions.filter((q) => moduleId === 'all' || q.moduleId === moduleId).map((q) => q.concept))].sort(), [moduleId])
  const last = (id: string): AnswerResult | undefined => history[id]?.[history[id].length - 1]?.result

  const list = interviewQuestions.filter((q) => {
    if (moduleId !== 'all' && q.moduleId !== moduleId) return false
    if (lessonId && q.lessonId !== lessonId) return false
    if (level !== 'all' && q.level !== level) return false
    if (type !== 'all' && q.type !== type) return false
    if (concept !== 'all' && q.concept !== concept) return false
    const l = last(q.id)
    if (status === 'new' && l) return false
    if (status === 'missed' && !(l && l !== 'correct')) return false
    if (status === 'correct' && l !== 'correct') return false
    if (status === 'bookmarked' && !bookmarks.includes(`question:${q.id}`)) return false
    if (text && !`${q.question} ${q.concept} ${q.relatedTopics.join(' ')}`.toLowerCase().includes(text.toLowerCase())) return false
    return true
  })

  const current = qId ? questionById[qId] : undefined
  useEffect(() => {
    if (current) visit(`question:${current.id}`, `Q: ${current.concept}`, `/interview?q=${current.id}`)
  }, [current, visit])
  if (current) {
    const i = list.findIndex((q) => q.id === current.id)
    const prev = i > 0 ? list[i - 1] : undefined
    const next = i >= 0 ? list[i + 1] : undefined
    const attempts = history[current.id] ?? []
    const marked = bookmarks.includes(`question:${current.id}`)
    return (
      <div className="mx-auto max-w-4xl">
        <Breadcrumbs items={[{ label: 'Interview Prep', to: '/interview' }, { label: moduleById[current.moduleId].title, to: `/interview?module=${current.moduleId}` }, { label: current.concept }]} />
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Button size="sm" variant="ghost" onClick={() => setParam('q', null)}><ArrowLeft size={14} /> Back to list</Button>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => toggleBookmark(`question:${current.id}`)}>{marked ? <BookmarkCheck size={14} className="text-primary" /> : <Bookmark size={14} />} {marked ? 'Bookmarked' : 'Bookmark'}</Button>
            {prev && <Button size="sm" onClick={() => setParam('q', prev.id)}><ArrowLeft size={13} /> Prev</Button>}
            {next && <Button size="sm" onClick={() => setParam('q', next.id)}>Next <ArrowRight size={13} /></Button>}
          </div>
        </div>
        <Card className="p-6">
          <QuestionView q={current} onGraded={(r, a) => answerQuestion(current.id, r, 'practice', current.moduleId, a)} />
        </Card>
        {attempts.length > 0 && (
          <p className="mt-3 text-xs text-muted">Your history on this question: {attempts.map((a) => a.result).join(' → ')}</p>
        )}
      </div>
    )
  }

  const answered = interviewQuestions.filter((q) => last(q.id)).length
  return (
    <div>
      <PageHeader
        icon={<MessagesSquare className="text-primary" size={22} />}
        title="Interview Preparation"
        subtitle={`${interviewQuestions.length} questions across 7 formats and 4 seniority levels. ${answered} answered so far. Answer before revealing — then grade yourself honestly.`}
        actions={<Link to="/interview/simulation"><Button variant="primary"><Timer size={15} /> Start interview simulation</Button></Link>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Filter questions…" className="pl-8" aria-label="Filter questions" />
        </div>
        <Select label="Category" value={moduleId} onChange={(v) => { setConcept('all'); setParam('module', v) }} options={[{ value: 'all', label: 'All categories' }, ...modules.map((m) => ({ value: m.id, label: m.title }))]} />
        <Select label="Difficulty" value={level} onChange={setLevel} options={[{ value: 'all', label: 'All levels' }, ...LEVELS.map((l) => ({ value: l, label: l }))]} />
        <Select label="Type" value={type} onChange={setType} options={[{ value: 'all', label: 'All types' }, ...(Object.keys(TYPE_LABEL) as InterviewType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] }))]} />
        <Select label="Concept" value={concept} onChange={setConcept} options={[{ value: 'all', label: 'All concepts' }, ...concepts.map((c) => ({ value: c, label: c }))]} />
        <Select label="Status" value={status} onChange={setStatus} options={[{ value: 'all', label: 'Any status' }, { value: 'new', label: 'Not answered' }, { value: 'missed', label: 'Missed / partial' }, { value: 'correct', label: 'Correct' }, { value: 'bookmarked', label: 'Bookmarked' }]} />
        {lessonId && lessonById[lessonId] && <Badge tone="primary">Lesson: {lessonById[lessonId].title} <button className="ml-1 cursor-pointer" onClick={() => setParam('lesson', null)} aria-label="Clear lesson filter">×</button></Badge>}
      </div>
      <p className="mb-2 text-xs text-muted">{list.length} question{list.length === 1 ? '' : 's'}</p>
      {list.length === 0 ? <Empty title="No questions match these filters" /> : (
        <Card className="divide-y divide-border">
          {list.map((q) => {
            const l = last(q.id)
            return (
              <button key={q.id} onClick={() => setParam('q', q.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-card-2 cursor-pointer">
                {l === 'correct' ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" /> : l === 'partial' ? <MinusCircle size={16} className="mt-0.5 shrink-0 text-warning" /> : l === 'incorrect' ? <XCircle size={16} className="mt-0.5 shrink-0 text-error" /> : <Circle size={16} className="mt-0.5 shrink-0 text-muted/60" />}
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-sm">{q.question.replace(/[`*]/g, '')}</div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Badge tone="muted">{moduleById[q.moduleId].title}</Badge>
                    <Badge tone="primary">{TYPE_LABEL[q.type]}</Badge>
                    <Badge>{q.concept}</Badge>
                    {bookmarks.includes(`question:${q.id}`) && <Bookmark size={12} className="text-primary" />}
                  </div>
                </div>
                <Badge tone={difficultyTone(q.level)}>{q.level}</Badge>
              </button>
            )
          })}
        </Card>
      )}
    </div>
  )
}
