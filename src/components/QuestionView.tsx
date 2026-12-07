import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, XCircle, MinusCircle, Eye } from 'lucide-react'
import type { InterviewQuestion } from '@/content/types'
import type { AnswerResult } from '@/store/useStore'
import { lessonById, moduleById } from '@/content'
import { Badge, Button, Textarea, difficultyTone } from './ui'
import { Markdown } from './Markdown'
import { CodeBlock } from './CodeBlock'
import { cn } from '@/lib/utils'

export const TYPE_LABEL: Record<InterviewQuestion['type'], string> = {
  'multiple-choice': 'Multiple choice', 'open-ended': 'Open-ended', 'code-analysis': 'Code analysis', debugging: 'Debugging',
  architecture: 'Architecture', 'trade-off': 'Trade-off', 'system-design': 'System design',
}

/**
 * Practice flow: answer first (choose an option or write your answer), then reveal the model answer.
 * Multiple choice is graded automatically; open questions are self-graded against the expected answer.
 */
export function QuestionView({ q, onGraded, compact, graded: gradedProp }: { q: InterviewQuestion; onGraded: (r: AnswerResult, answer?: string) => void; compact?: boolean; graded?: AnswerResult }) {
  const [choice, setChoice] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [graded, setGraded] = useState<AnswerResult | null>(gradedProp ?? null)
  useEffect(() => { setChoice(null); setText(''); setRevealed(false); setGraded(gradedProp ?? null) }, [q.id, gradedProp])

  const isMC = q.type === 'multiple-choice' && q.options
  const submitMC = () => {
    if (choice === null) return
    const r: AnswerResult = choice === q.correctIndex ? 'correct' : 'incorrect'
    setRevealed(true); setGraded(r); onGraded(r, q.options![choice])
  }
  const grade = (r: AnswerResult) => { setGraded(r); onGraded(r, text || undefined) }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="primary">{TYPE_LABEL[q.type]}</Badge>
        <Badge tone={difficultyTone(q.level)}>{q.level}</Badge>
        <Badge tone="muted">{moduleById[q.moduleId].title}</Badge>
        <Badge>{q.concept}</Badge>
      </div>
      <div className="text-base font-medium leading-relaxed"><Markdown>{q.question}</Markdown></div>
      {q.code && <CodeBlock code={q.code} title="Code" playground={false} />}

      {isMC ? (
        <div className="grid gap-2">
          {q.options!.map((o, i) => {
            const chosen = choice === i
            const correct = i === q.correctIndex
            return (
              <button key={i} disabled={revealed} onClick={() => setChoice(i)}
                className={cn('flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm cursor-pointer disabled:cursor-default',
                  !revealed && (chosen ? 'border-primary bg-primary/10' : 'border-border hover:bg-card-2'),
                  revealed && correct && 'border-success/60 bg-success/10',
                  revealed && chosen && !correct && 'border-error/60 bg-error/10',
                  revealed && !chosen && !correct && 'opacity-60')}>
                <span className="font-mono text-xs text-muted">{String.fromCharCode(65 + i)}</span><span className="flex-1">{o}</span>
              </button>
            )
          })}
          {!revealed && <Button variant="primary" className="w-fit" disabled={choice === null} onClick={submitMC}>Submit answer</Button>}
        </div>
      ) : (
        !revealed && (
          <div className="space-y-2">
            <Textarea rows={compact ? 4 : 6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Answer as you would out loud in the interview: structure, trade-offs, examples…" aria-label="Your answer" />
            <Button variant="primary" onClick={() => setRevealed(true)}><Eye size={14} /> {text.trim() ? 'Compare with model answer' : 'Reveal model answer'}</Button>
          </div>
        )
      )}

      {revealed && (
        <div className="space-y-4 rounded-lg border border-border bg-card-2/40 p-4">
          {!isMC && text.trim() && (
            <div>
              <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Your answer</h4>
              <p className="whitespace-pre-wrap text-sm">{text}</p>
            </div>
          )}
          <Block title="Expected answer"><Markdown>{q.expectedAnswer}</Markdown></Block>
          <Block title="Explanation"><Markdown>{q.explanation}</Markdown></Block>
          <Block title="Why this is correct"><Markdown>{q.whyCorrect}</Markdown></Block>
          {!compact && (
            <div className="grid gap-4 md:grid-cols-2">
              <Block title="Common mistakes"><ul className="list-disc space-y-1 pl-4 text-sm">{q.commonMistakes.map((m) => <li key={m}>{m}</li>)}</ul></Block>
              <Block title="Follow-up questions"><ul className="list-disc space-y-1 pl-4 text-sm">{q.followUps.map((m) => <li key={m}>{m}</li>)}</ul></Block>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
            Related: {q.relatedTopics.map((t) => <Badge key={t} tone="muted">{t}</Badge>)}
            {q.lessonId && lessonById[q.lessonId] && <Link to={`/lesson/${q.lessonId}`} className="ml-2 text-primary underline">Lesson: {lessonById[q.lessonId].title}</Link>}
          </div>
          {!isMC && (
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <span className="text-xs text-muted">{graded ? 'You graded this:' : 'How did you do?'}</span>
              <GradeBtn active={graded === 'correct'} onClick={() => grade('correct')} tone="success" icon={<CheckCircle2 size={13} />}>Nailed it</GradeBtn>
              <GradeBtn active={graded === 'partial'} onClick={() => grade('partial')} tone="warning" icon={<MinusCircle size={13} />}>Partially</GradeBtn>
              <GradeBtn active={graded === 'incorrect'} onClick={() => grade('incorrect')} tone="error" icon={<XCircle size={13} />}>Missed it</GradeBtn>
            </div>
          )}
          {isMC && graded && <p className={cn('text-sm font-semibold', graded === 'correct' ? 'text-success' : 'text-error')}>{graded === 'correct' ? 'Correct' : 'Incorrect'}</p>}
        </div>
      )}
    </div>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h4><div className="text-sm">{children}</div></div>
}

function GradeBtn({ active, onClick, tone, icon, children }: { active: boolean; onClick: () => void; tone: 'success' | 'warning' | 'error'; icon: React.ReactNode; children: React.ReactNode }) {
  const c = { success: 'border-success/50 text-success', warning: 'border-warning/50 text-warning', error: 'border-error/50 text-error' }[tone]
  const bg = { success: 'bg-success/15', warning: 'bg-warning/15', error: 'bg-error/15' }[tone]
  return <button onClick={onClick} className={cn('inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer', c, active && bg)}>{icon}{children}</button>
}
