import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, Bookmark, BookmarkCheck, CheckCircle2, Circle, Eye, FlaskConical, Lightbulb, Play, RotateCcw, XCircle, Code2 } from 'lucide-react'
import { challengeById, challenges, moduleById } from '@/content'
import { useStore } from '@/store/useStore'
import { buildHarness, definesMain, parseTestOutput, type TestResult } from '@/lib/harness'
import { runKotlin, parseCompilerMessages, type RunResponse } from '@/lib/kotlin'
import { useRunnerStatus } from '@/lib/useRunnerStatus'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { CodeEditor } from '@/components/CodeEditor'
import { CodeBlock } from '@/components/CodeBlock'
import { Markdown } from '@/components/Markdown'
import { RunnerStatusBar } from '@/components/RunnerStatus'
import { Badge, Button, Card, ConfirmDialog, Tabs, difficultyTone } from '@/components/ui'
import { NotFound } from '@/components/NotFound'
import { cn } from '@/lib/utils'

export default function ChallengeDetail() {
  const { id = '' } = useParams()
  const c = challengeById[id]
  const st = useStore((s) => s.challenges[id])
  const bookmarked = useStore((s) => s.bookmarks.includes(`challenge:${id}`))
  const { updateChallenge, recordChallengeRun, markChallengeSolvedManually, toggleBookmark, visit } = useStore.getState()
  const { status } = useRunnerStatus()
  const [code, setCode] = useState(() => st?.code ?? c?.starterCode ?? '')
  const [running, setRunning] = useState(false)
  const [run, setRun] = useState<{ res: RunResponse; tests: TestResult[]; userOutput: string } | null>(null)
  const [tab, setTab] = useState<'problem' | 'hints' | 'solution'>('problem')
  const [confirmSolution, setConfirmSolution] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const saveTimer = useRef<number | undefined>(undefined)

  useEffect(() => { if (c) visit(`challenge:${c.id}`, `Challenge: ${c.title}`, `/challenges/${c.id}`) }, [c, visit])
  useEffect(() => {
    // Reset local state when navigating between challenges.
    setCode(useStore.getState().challenges[id]?.code ?? challengeById[id]?.starterCode ?? '')
    setRun(null)
    setTab('problem')
  }, [id])

  const onChange = (v: string) => {
    setCode(v)
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => updateChallenge(id, { code: v }), 400)
  }

  const runTests = useCallback(async () => {
    if (!c || running) return
    setRunning(true)
    const res = await runKotlin(buildHarness(c, code))
    const parsed = parseTestOutput(res.stdout, c.tests.length)
    setRun({ res, tests: parsed.results, userOutput: parsed.userOutput })
    if (res.phase === 'run' || res.phase === 'compile') {
      const passed = parsed.results.filter((r) => r.status === 'pass').length
      recordChallengeRun(c.id, c.title, c.moduleId, res.phase === 'compile' ? 0 : passed, c.tests.length)
    }
    setRunning(false)
  }, [c, code, running, recordChallengeRun])

  const markers = useMemo(() => {
    if (run?.res.phase !== 'compile') return []
    const n = code.split('\n').length
    return parseCompilerMessages(run.res.stderr).filter((m) => m.line <= n)
  }, [run, code])

  if (!c) return <NotFound what="Challenge" />
  const hintsRevealed = st?.hintsRevealed ?? 0
  const idx = challenges.findIndex((x) => x.id === c.id)
  const nextC = challenges[idx + 1]
  const canRun = !!status?.available && (!c.needsCoroutines || status.hasCoroutines)
  const passed = run?.tests.filter((t) => t.status === 'pass').length ?? 0
  const userMain = definesMain(code)
  const harnessDiags = run?.res.phase === 'compile' ? parseCompilerMessages(run.res.stderr) : []
  const userLines = code.split('\n').length

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Challenges', to: '/challenges' }, { label: moduleById[c.moduleId].title, to: `/challenges?module=${c.moduleId}` }, { label: c.title }]} />
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{c.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={difficultyTone(c.difficulty)}>{c.difficulty}</Badge>
            <Badge>{c.category}</Badge>
            {c.needsCoroutines && <Badge tone="primary">needs kotlinx-coroutines</Badge>}
            {st?.solved && <Badge tone="success"><CheckCircle2 size={10} /> {st.verified ? 'Solved · verified by tests' : 'Solved · self-reported'}</Badge>}
            {!!st?.attempts && <Badge tone="muted">{st.attempts} attempt{st.attempts > 1 ? 's' : ''}</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => toggleBookmark(`challenge:${c.id}`)}>{bookmarked ? <BookmarkCheck size={14} className="text-primary" /> : <Bookmark size={14} />} {bookmarked ? 'Bookmarked' : 'Bookmark'}</Button>
          {nextC && <Link to={`/challenges/${nextC.id}`}><Button size="sm">Next challenge →</Button></Link>}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Card className="min-w-0 self-start">
          <div className="border-b border-border p-3">
            <Tabs value={tab} onChange={setTab} tabs={[
              { value: 'problem', label: 'Problem' },
              { value: 'hints', label: `Hints (${hintsRevealed}/${c.hints.length})` },
              { value: 'solution', label: 'Solution' },
            ]} />
          </div>
          <div className="space-y-5 p-5">
            {tab === 'problem' && (
              <>
                <Markdown>{c.statement}</Markdown>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Spec title="Input">{c.inputSpec}</Spec>
                  <Spec title="Output">{c.outputSpec}</Spec>
                </div>
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Constraints</h4>
                  <ul className="space-y-1 text-sm">{c.constraints.map((x) => <li key={x} className="font-mono text-xs">• {x}</li>)}</ul>
                </div>
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Examples</h4>
                  {c.examples.map((e, i) => (
                    <div key={i} className="rounded-lg border border-border bg-code p-3 font-mono text-xs">
                      <div><span className="text-muted">Input: </span>{e.input}</div>
                      <div><span className="text-muted">Output: </span>{e.output}</div>
                      {e.explanation && <div className="mt-1 font-sans text-muted">{e.explanation}</div>}
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-border p-3 text-sm">
                  <span className="text-muted">Target complexity: </span>time <code className="font-mono">{c.complexity.time}</code>, space <code className="font-mono">{c.complexity.space}</code>
                </div>
              </>
            )}
            {tab === 'hints' && (
              <div className="space-y-2">
                <p className="text-xs text-muted">Hints are revealed one at a time — try to make progress after each one.</p>
                {c.hints.slice(0, hintsRevealed).map((h, i) => (
                  <div key={i} className="flex gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm"><Lightbulb size={15} className="mt-0.5 shrink-0 text-warning" /><span><b>Hint {i + 1}.</b> {h}</span></div>
                ))}
                {hintsRevealed < c.hints.length
                  ? <Button size="sm" onClick={() => updateChallenge(c.id, { hintsRevealed: hintsRevealed + 1 })}><Lightbulb size={13} /> Reveal hint {hintsRevealed + 1}</Button>
                  : <p className="text-xs text-muted">All hints revealed.</p>}
              </div>
            )}
            {tab === 'solution' && (
              st?.solutionRevealed ? (
                <div className="space-y-4">
                  <CodeBlock code={c.solution} title="Reference solution" />
                  <Markdown>{c.solutionExplanation}</Markdown>
                  <div className="rounded-lg border border-border p-3 text-sm">Complexity — time <code className="font-mono">{c.complexity.time}</code>, space <code className="font-mono">{c.complexity.space}</code></div>
                </div>
              ) : (
                <div className="space-y-3 text-sm">
                  <p className="text-muted">Seeing the solution before trying is the fastest way to forget it. Try the hints first.</p>
                  <Button onClick={() => setConfirmSolution(true)}><Eye size={14} /> Reveal solution</Button>
                </div>
              )
            )}
          </div>
        </Card>

        <div className="min-w-0 space-y-3">
          <RunnerStatusBar needsCoroutines={c.needsCoroutines} />
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
              <Button variant="primary" size="sm" onClick={runTests} disabled={running || !canRun} title={canRun ? 'Run tests (Ctrl+Enter)' : 'Local Kotlin runner not available'}>
                <FlaskConical size={13} /> {running ? 'Running tests…' : `Run ${c.tests.length} tests`}
              </Button>
              <Button size="sm" onClick={() => setConfirmReset(true)}><RotateCcw size={13} /> Reset to starter</Button>
              <Link to="/playground" state={{ code, title: c.title }}><Button size="sm" variant="ghost"><Code2 size={13} /> Open in playground</Button></Link>
              <span className="ml-auto text-[11px] text-muted">Code auto-saves</span>
            </div>
            {userMain && (
              <div className="flex items-center gap-2 border-b border-warning/30 bg-warning/8 px-3 py-2 text-xs text-warning">
                <AlertTriangle size={13} /> Remove your own <code className="font-mono">fun main</code> — the test harness generates one.
              </div>
            )}
            <CodeEditor value={code} onChange={onChange} height="46vh" markers={markers} onRun={runTests} className="rounded-none border-0" />
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <h3 className="text-sm font-semibold">Test cases</h3>
              {run && run.res.phase === 'run' && <Badge tone={passed === c.tests.length ? 'success' : 'warning'}>{passed}/{c.tests.length} passed</Badge>}
              {run && run.res.phase === 'compile' && <Badge tone="error">Compilation failed</Badge>}
            </div>
            {run?.res.phase === 'compile' && (
              <div className="space-y-1 border-b border-border p-3">
                {harnessDiags.length ? harnessDiags.map((d, i) => (
                  <div key={i} className="rounded-md border border-error/40 bg-error/8 px-2.5 py-1.5 font-mono text-xs text-error">
                    {d.line <= userLines ? `line ${d.line}:${d.col}` : 'test harness'} — {d.message}
                  </div>
                )) : <pre className="whitespace-pre-wrap font-mono text-xs text-error">{run.res.stderr}</pre>}
                {harnessDiags.some((d) => d.line > userLines) && <p className="text-xs text-muted">Errors in the harness usually mean a function signature differs from the starter code.</p>}
              </div>
            )}
            {run && (run.res.phase === 'unavailable' || run.res.phase === 'network' || run.res.phase === 'invalid') && (
              <p className="border-b border-border p-3 text-xs text-warning">Not executed: {run.res.stderr}</p>
            )}
            <div className="divide-y divide-border">
              {c.tests.map((t, i) => {
                const r = run?.tests[i]
                const ran = run?.res.phase === 'run'
                return (
                  <div key={i} className="flex items-start gap-3 px-4 py-2.5 text-xs">
                    {!ran ? <Circle size={14} className="mt-0.5 text-muted/60" /> : r?.status === 'pass' ? <CheckCircle2 size={14} className="mt-0.5 text-success" /> : <XCircle size={14} className="mt-0.5 text-error" />}
                    <div className="min-w-0 flex-1 space-y-0.5 font-mono">
                      <div><span className="text-muted">input    </span>{t.input}</div>
                      <div><span className="text-muted">expected </span>{t.expected}</div>
                      {ran && r && r.status !== 'pass' && (
                        <div className={cn(r.status === 'missing' ? 'text-warning' : 'text-error')}>
                          <span className="text-muted">{r.status === 'error' ? 'threw    ' : 'actual   '}</span>
                          {r.status === 'missing' ? (run?.res.timedOut ? 'not reached (timed out)' : 'not reached (program crashed earlier)') : r.actual}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            {run?.userOutput && (
              <div className="border-t border-border p-3">
                <div className="mb-1 text-[10px] uppercase tracking-wide text-muted">Your program’s output</div>
                <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded bg-code p-2 font-mono text-xs">{run.userOutput}</pre>
              </div>
            )}
            {run?.res.phase === 'run' && run.res.stderr && (
              <div className="border-t border-border p-3"><pre className="max-h-40 overflow-auto whitespace-pre-wrap font-mono text-xs text-error">{run.res.stderr}</pre></div>
            )}
            {!canRun && !st?.solved && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card-2/40 p-3 text-xs text-muted">
                <span>Can’t run tests here? Trace each case above by hand, then record the result honestly.</span>
                <Button size="sm" onClick={() => markChallengeSolvedManually(c.id, c.title, c.moduleId)}><Play size={12} /> Mark solved (self-reported)</Button>
              </div>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog open={confirmSolution} onOpenChange={setConfirmSolution} title="Reveal the solution?" danger={false} confirmLabel="Reveal"
        description="This is recorded in your challenge history. You can still solve it yourself afterwards."
        onConfirm={() => updateChallenge(c.id, { solutionRevealed: true })} />
      <ConfirmDialog open={confirmReset} onOpenChange={setConfirmReset} title="Reset your code?" confirmLabel="Reset"
        description="Your current code for this challenge will be replaced by the starter code."
        onConfirm={() => { setCode(c.starterCode); updateChallenge(c.id, { code: c.starterCode }) }} />
    </div>
  )
}

function Spec({ title, children }: { title: string; children: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h4>
      <p className="text-sm">{children}</p>
    </div>
  )
}
