import { CheckCircle2, Cpu, RefreshCw, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useRunnerStatus } from '@/lib/useRunnerStatus'
import { HOSTED } from '@/lib/kotlin'
import { Badge, Button } from './ui'

/** Compact runner indicator with an honest explanation when Kotlin can't be executed. */
export function RunnerStatusBar({ needsCoroutines }: { needsCoroutines?: boolean }) {
  const { status, checking, refresh } = useRunnerStatus()
  if (!status) return <div className="text-xs text-muted">Checking local Kotlin toolchain…</div>
  if (HOSTED)
    return (
      <Notice>
        <b>Hosted version:</b> you can read, edit and check code here, but executing Kotlin needs the local version. Clone the repo and run <code>npm run dev</code> (see <a className="underline" href="https://github.com/DGOSalazar/android-senior-engineering-academy/blob/main/RUNNING.md" target="_blank" rel="noreferrer">RUNNING.md</a>). Nothing is simulated.
      </Notice>
    )
  if (!status.reachable)
    return (
      <Notice>
        The local runner endpoint isn’t reachable. Kotlin execution needs the app to be served by <code>npm run dev</code> or <code>npm run preview</code> (the runner is a local Vite middleware).
      </Notice>
    )
  if (!status.available)
    return (
      <Notice action={<Button size="sm" onClick={() => refresh()} disabled={checking}><RefreshCw size={12} className={checking ? 'animate-spin' : ''} /> Re-check</Button>}>
        <b>Kotlin compiler not found</b> — code can be edited, saved and checked against expected output, but not executed.
        {!status.java && ' Java was not found either.'} Install <code>kotlinc</code> (see <Link to="/settings#runner" className="underline">Settings → Kotlin runner</Link>) and press Re-check. Nothing is simulated.
      </Notice>
    )
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
      <Badge tone="success"><Cpu size={10} /> kotlinc {status.kotlinVersion ?? ''}</Badge>
      {status.hasCoroutines ? <Badge tone="primary"><CheckCircle2 size={10} /> coroutines on classpath</Badge> : needsCoroutines ? (
        <Badge tone="warning">kotlinx-coroutines jar missing — see Settings</Badge>
      ) : null}
      <span>Runs locally · compile can take 5–20s</span>
    </div>
  )
}

function Notice({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-warning/40 bg-warning/8 p-3 text-xs leading-relaxed">
      <div className="flex gap-2"><TriangleAlert size={14} className="mt-0.5 shrink-0 text-warning" /><div className="[&_code]:rounded [&_code]:bg-card-2 [&_code]:px-1 [&_code]:font-mono">{children}</div></div>
      {action}
    </div>
  )
}
