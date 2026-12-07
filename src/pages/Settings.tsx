import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Download, Upload, RotateCcw, Moon, Sun, Cpu, RefreshCw, Settings as SettingsIcon, CheckCircle2, XCircle, Database } from 'lucide-react'
import { useStore, snapshot, isAppData, type AppData } from '@/store/useStore'
import { useRunnerStatus } from '@/lib/useRunnerStatus'
import { Badge, Button, Card, CardHeader, ConfirmDialog, PageHeader } from '@/components/ui'
import { CodeBlock } from '@/components/CodeBlock'
import { dayKey } from '@/lib/utils'

export default function SettingsPage() {
  const theme = useStore((s) => s.theme)
  const paused = useStore((s) => s.trackingPaused)
  const { setTheme, setTrackingPaused, importData, resetAll } = useStore.getState()
  const { status, checking, refresh } = useRunnerStatus()
  const [confirmReset, setConfirmReset] = useState(false)
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const location = useLocation()
  const data = useStore()

  useEffect(() => { if (location.hash === '#runner') setTimeout(() => document.getElementById('runner')?.scrollIntoView({ behavior: 'smooth' }), 50) }, [location.hash])

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ app: 'android-senior-academy', exportedAt: new Date().toISOString(), data: snapshot() }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `asea-progress-${dayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg({ ok: true, text: 'Progress exported.' })
  }

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try {
      const parsed = JSON.parse(await f.text()) as unknown
      const candidate = (parsed && typeof parsed === 'object' && 'data' in parsed ? (parsed as { data: unknown }).data : parsed)
      if (!isAppData(candidate)) throw new Error('This file is not an Android Senior Academy export (version 1).')
      setPendingImport(candidate)
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not read file.' })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const counts = {
    lessons: Object.keys(data.lessons).length, cards: Object.keys(data.cards).length, questions: Object.keys(data.questions).length,
    challenges: Object.keys(data.challenges).length, snippets: data.snippets.length, designs: Object.keys(data.designs).length, notes: Object.values(data.notes).filter(Boolean).length,
  }

  return (
    <div className="space-y-5">
      <PageHeader icon={<SettingsIcon className="text-primary" size={22} />} title="Settings & Data" subtitle="Everything is stored locally in this browser (IndexedDB). No account, no server, no tracking." />
      {msg && <div className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${msg.ok ? 'border-success/40 bg-success/8 text-success' : 'border-error/40 bg-error/8 text-error'}`}>{msg.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />}{msg.text}</div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Appearance & tracking" />
          <div className="space-y-4 px-5 pb-5">
            <div className="flex items-center justify-between">
              <div><div className="text-sm font-medium">Theme</div><div className="text-xs text-muted">Dark is the default IDE-style theme.</div></div>
              <div className="flex gap-1">
                <Button size="sm" variant={theme === 'dark' ? 'primary' : 'secondary'} onClick={() => setTheme('dark')}><Moon size={13} /> Dark</Button>
                <Button size="sm" variant={theme === 'light' ? 'primary' : 'secondary'} onClick={() => setTheme('light')}><Sun size={13} /> Light</Button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div><div className="text-sm font-medium">Study time tracking</div><div className="text-xs text-muted">Counts time only while this tab is visible and you interacted in the last 2 minutes.</div></div>
              <Button size="sm" onClick={() => setTrackingPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</Button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Your data" icon={<Database size={15} />} subtitle="Auto-saved on every change" />
          <div className="space-y-4 px-5 pb-5">
            <div className="flex flex-wrap gap-1.5 text-xs">
              {Object.entries(counts).map(([k, v]) => <Badge key={k} tone="muted">{v} {k}</Badge>)}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={exportJson}><Download size={14} /> Export JSON</Button>
              <Button onClick={() => fileRef.current?.click()}><Upload size={14} /> Import JSON</Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Import file" />
              <Button variant="danger" onClick={() => setConfirmReset(true)}><RotateCcw size={14} /> Reset all progress</Button>
            </div>
          </div>
        </Card>
      </div>

      <Card id="runner" className="scroll-mt-20">
        <CardHeader title="Kotlin runner" icon={<Cpu size={15} />} subtitle="Code runs on your machine with your own kotlinc + JVM via the local dev/preview server."
          action={<Button size="sm" onClick={() => refresh()} disabled={checking}><RefreshCw size={13} className={checking ? 'animate-spin' : ''} /> Re-check</Button>} />
        <div className="space-y-4 px-5 pb-5 text-sm">
          {!status ? <p className="text-muted">Checking…</p> : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Item ok={status.reachable} label="Runner endpoint" value={status.reachable ? 'reachable' : 'not reachable (static hosting?)'} />
              <Item ok={!!status.java} label="Java" value={status.java ?? 'not found'} />
              <Item ok={!!status.kotlinc} label="kotlinc" value={status.kotlinc ? `${status.kotlinVersion ?? ''} ${status.kotlinc}` : 'not found'} />
              <Item ok={status.hasCoroutines} label="Coroutines jar" value={status.hasCoroutines ? status.libs.join(', ') : 'not in kotlin-libs/'} />
            </div>
          )}
          <div className="space-y-2">
            <p className="font-medium">Set up execution (one-time)</p>
            <ol className="list-decimal space-y-2 pl-5 text-muted">
              <li>Install a JDK 17+ (you need <code className="font-mono">java</code> on PATH or <code className="font-mono">JAVA_HOME</code>).</li>
              <li>Install the Kotlin command-line compiler — e.g. <code className="font-mono">winget install JetBrains.Kotlin.Compiler</code> / <code className="font-mono">scoop install kotlin</code> (Windows), <code className="font-mono">brew install kotlin</code> (macOS), <code className="font-mono">sdk install kotlin</code> (SDKMAN), or unzip the release from github.com/JetBrains/kotlin/releases into <code className="font-mono">%LOCALAPPDATA%\Programs\kotlinc</code> (auto-detected) or set <code className="font-mono">KOTLIN_HOME</code>.</li>
              <li>For coroutine examples/challenges, put <code className="font-mono">kotlinx-coroutines-core-jvm-&lt;version&gt;.jar</code> into the project’s <code className="font-mono">kotlin-libs/</code> folder (see its README).</li>
              <li>Restart <code className="font-mono">npm run dev</code> if PATH changed, then press <b>Re-check</b>.</li>
            </ol>
            <CodeBlock language="bash" title="Verify in a terminal" playground={false} code={'java -version\nkotlinc -version'} />
          </div>
        </div>
      </Card>

      <ConfirmDialog open={confirmReset} onOpenChange={setConfirmReset} title="Reset all progress?" confirmLabel="Yes, erase everything"
        description="This permanently deletes lessons progress, flashcard schedules, answers, challenge code, notes, snippets, designs and history from this browser. Export first if you might want it back."
        onConfirm={() => { resetAll(); setMsg({ ok: true, text: 'All progress was reset.' }) }} />
      <ConfirmDialog open={!!pendingImport} onOpenChange={(o) => !o && setPendingImport(null)} title="Replace current progress with this file?" confirmLabel="Import and replace"
        description="Your current local progress will be overwritten by the imported data."
        onConfirm={() => { if (pendingImport) { importData(pendingImport); setTheme(pendingImport.theme ?? theme); setMsg({ ok: true, text: 'Progress imported.' }) } }} />
    </div>
  )
}

function Item({ ok, label, value }: { ok: boolean; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted">{ok ? <CheckCircle2 size={12} className="text-success" /> : <XCircle size={12} className="text-error" />}{label}</div>
      <div className="mt-1 break-all font-mono text-xs">{value}</div>
    </div>
  )
}
