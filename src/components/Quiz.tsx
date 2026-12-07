import { useState } from 'react'
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import type { QuizQuestion } from '@/content/types'
import { Button } from './ui'
import { cn } from '@/lib/utils'

/** Lesson assessment. Score is reported once every question is answered. */
export function Quiz({ questions, best, onComplete }: { questions: QuizQuestion[]; best?: number; onComplete: (score: number) => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [submitted, setSubmitted] = useState(false)
  const answered = Object.keys(answers).length
  const correct = questions.filter((q) => answers[q.id] === q.correctIndex).length

  const submit = () => {
    setSubmitted(true)
    onComplete(correct / questions.length)
  }
  const retry = () => { setAnswers({}); setSubmitted(false) }

  return (
    <div className="space-y-4">
      {best !== undefined && <p className="text-xs text-muted">Best score so far: <span className="text-fg">{Math.round(best * 100)}%</span></p>}
      {questions.map((q, i) => (
        <div key={q.id} className="rounded-lg border border-border p-4">
          <p className="mb-3 text-sm font-medium">{i + 1}. {q.prompt}</p>
          <div className="grid gap-2">
            {q.options.map((o, idx) => {
              const chosen = answers[q.id] === idx
              const isCorrect = idx === q.correctIndex
              return (
                <button
                  key={idx}
                  disabled={submitted}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: idx }))}
                  className={cn(
                    'flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors cursor-pointer disabled:cursor-default',
                    !submitted && (chosen ? 'border-primary bg-primary/10' : 'border-border hover:bg-card-2'),
                    submitted && isCorrect && 'border-success/60 bg-success/10',
                    submitted && chosen && !isCorrect && 'border-error/60 bg-error/10',
                    submitted && !chosen && !isCorrect && 'border-border opacity-60',
                  )}
                >
                  <span className="mt-0.5 font-mono text-xs text-muted">{String.fromCharCode(65 + idx)}</span>
                  <span className="flex-1">{o}</span>
                  {submitted && isCorrect && <CheckCircle2 size={15} className="text-success" />}
                  {submitted && chosen && !isCorrect && <XCircle size={15} className="text-error" />}
                </button>
              )
            })}
          </div>
          {submitted && <p className="mt-3 rounded-md bg-card-2 p-3 text-xs leading-relaxed text-muted"><span className="font-semibold text-fg">Why: </span>{q.explanation}</p>}
        </div>
      ))}
      <div className="flex items-center gap-3">
        {!submitted ? (
          <Button variant="primary" disabled={answered < questions.length} onClick={submit}>Submit answers ({answered}/{questions.length})</Button>
        ) : (
          <>
            <span className={cn('text-sm font-semibold', correct === questions.length ? 'text-success' : correct / questions.length >= 0.6 ? 'text-warning' : 'text-error')}>
              Score: {correct}/{questions.length} ({Math.round((correct / questions.length) * 100)}%)
            </span>
            <Button size="sm" onClick={retry}><RotateCcw size={13} /> Retry</Button>
          </>
        )}
      </div>
    </div>
  )
}
