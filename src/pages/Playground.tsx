import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Copy, FilePlus2, FolderOpen, Play, Plus, RotateCcw, Save, Trash2, X, Code2, BookOpen } from 'lucide-react'
import { playgroundExamples } from '@/content'
import type { PlaygroundExample } from '@/content/types'
import { useStore } from '@/store/useStore'
import { runKotlin, parseCompilerMessages, usesCoroutines, type RunResponse } from '@/lib/kotlin'
import { useRunnerStatus } from '@/lib/useRunnerStatus'
import { CodeEditor } from '@/components/CodeEditor'
import { OutputPanel } from '@/components/OutputPanel'
import { RunnerStatusBar } from '@/components/RunnerStatus'
import { Badge, Button, Card, Dialog, DialogContent, Empty, Input, PageHeader, Tabs, Textarea } from '@/components/ui'
import { cn, relativeTime, uid } from '@/lib/utils'

interface Tab { id: string; title: string; code: string; original: string; snippetId?: string; exampleId?: string; stdin: string }

const TABS_KEY = 'asea-playground-tabs'
const DEFAULT_CODE = `fun main() {
    val skills = listOf("Kotlin", "Coroutines", "Compose", "Architecture")
    skills.forEachIndexed { i, s -> println("\${i + 1}. $s") }
}
`

function loadTabs(): Tab[] {
  try {
    const raw = localStorage.getItem(TABS_KEY)
    if (raw) {
      const t = JSON.parse(raw) as Tab[]
      if (Array.isArray(t) && t.length) return t
    }
  } catch { /* ignore */ }
  return [{ id: uid('tab'), title: 'Scratch.kt', code: DEFAULT_CODE, original: DEFAULT_CODE, stdin: '' }]
}

export default function Playground() {
  const [tabs, setTabs] = useState<Tab[]>(loadTabs)
  const [activeId, setActiveId] = useState(() => tabs[0].id)
  const [results, setResults] = useState<Record<string, RunResponse | null>>({})
  const [running, setRunning] = useState(false)
  const [copied, setCopied] = useState(false)
  const [panel, setPanel] = useState<'output' | 'input'>('output')
  const [examplesOpen, setExamplesOpen] = useState(false)
  const [snippetsOpen, setSnippetsOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [saveTitle, setSaveTitle] = useState('')
  const { status } = useRunnerStatus()
  const snippets = useStore((s) => s.snippets)
  const { saveSnippet, deleteSnippet } = useStore.getState()
  const location = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()

  const active = tabs.find((t) => t.id === activeId) ?? tabs[0]
  const example = active.exampleId ? playgroundExamples.find((e) => e.id === active.exampleId) : undefined

  useEffect(() => { localStorage.setItem(TABS_KEY, JSON.stringify(tabs)) }, [tabs])

  const openTab = useCallback((t: Omit<Tab, 'id' | 'original' | 'stdin'> & { stdin?: string }) => {
    const id = uid('tab')
    setTabs((cur) => [...cur, { ...t, id, original: t.code, stdin: t.stdin ?? '' }])
    setActiveId(id)
  }, [])

  // Code handed over from lessons ("Open in playground") or ?example= links.
  // A ref keyed on the history entry prevents StrictMode's double effect from opening two tabs.
  const handled = useRef<string | null>(null)
  useEffect(() => {
    const st = location.state as { code?: string; title?: string } | null
    if (st?.code && handled.current !== location.key) {
      handled.current = location.key
      openTab({ title: `${(st.title ?? 'Lesson').slice(0, 40)}.kt`, code: st.code })
      navigate(location.pathname + location.search, { replace: true, state: null })
    }
  }, [location.state, location.key, location.pathname, location.search, navigate, openTab])
  useEffect(() => {
    const ex = params.get('example')
    if (!ex || handled.current === `ex:${location.key}`) return
    handled.current = `ex:${location.key}`
    const e = playgroundExamples.find((x) => x.id === ex)
    if (e) openTab({ title: `${e.title}.kt`, code: e.code, exampleId: e.id })
    params.delete('example')
    setParams(params, { replace: true })
  }, [params, setParams, openTab, location.key])

  const update = (patch: Partial<Tab>) => setTabs((cur) => cur.map((t) => (t.id === active.id ? { ...t, ...patch } : t)))

  const closeTab = (id: string) => {
    setTabs((cur) => {
      const next = cur.filter((t) => t.id !== id)
      const final = next.length ? next : [{ id: uid('tab'), title: 'Scratch.kt', code: DEFAULT_CODE, original: DEFAULT_CODE, stdin: '' }]
      if (id === activeId) setActiveId(final[Math.max(0, cur.findIndex((t) => t.id === id) - 1)]?.id ?? final[0].id)
      return final
    })
  }

  const run = useCallback(async () => {
    if (running) return
    setRunning(true)
    setPanel('output')
    const r = await runKotlin(active.code, active.stdin)
    setResults((cur) => ({ ...cur, [active.id]: r }))
    setRunning(false)
  }, [active, running])

  const copy = async () => {
    try { await navigator.clipboard.writeText(active.code); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ }
  }

  const doSave = () => {
    const title = saveTitle.trim() || active.title
    const id = saveSnippet({ id: active.snippetId, title, code: active.code })
    update({ snippetId: id, title: title.endsWith('.kt') ? title : `${title}.kt`, original: active.code })
    setSaveOpen(false)
  }

  const result = results[active.id] ?? null
  const markers = useMemo(() => (result?.phase === 'compile' ? parseCompilerMessages(result.stderr) : []), [result])
  const canRun = !!status?.available
  const isAndroidOnly = example?.runnable === false
  const dirty = active.code !== active.original

  return (
    <div>
      <PageHeader
        icon={<Code2 className="text-primary" size={22} />}
        title="Code Playground"
        subtitle="Write and run Kotlin locally. Multiple tabs, saved snippets and curated examples. Android/Compose snippets are editable but need an Android project to run."
        actions={<>
          <Button size="sm" onClick={() => setExamplesOpen(true)}><BookOpen size={14} /> Examples</Button>
          <Button size="sm" onClick={() => setSnippetsOpen(true)}><FolderOpen size={14} /> My snippets ({snippets.length})</Button>
        </>}
      />
      <div className="mb-3"><RunnerStatusBar needsCoroutines={usesCoroutines(active.code)} /></div>

      <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
        <Card className="min-w-0 overflow-hidden">
          <div className="flex items-center gap-1 overflow-x-auto border-b border-border bg-bg-2 px-2 pt-2">
            {tabs.map((t) => (
              <div key={t.id} className={cn('group flex shrink-0 items-center gap-1 rounded-t-lg border border-b-0 px-3 py-1.5 text-xs', t.id === active.id ? 'border-border bg-card text-fg' : 'border-transparent text-muted hover:text-fg')}>
                <button onClick={() => setActiveId(t.id)} className="max-w-48 truncate cursor-pointer">{t.title}{t.code !== t.original && ' •'}</button>
                <button onClick={() => closeTab(t.id)} className="rounded p-0.5 opacity-60 hover:bg-card-2 hover:opacity-100 cursor-pointer" aria-label={`Close ${t.title}`}><X size={11} /></button>
              </div>
            ))}
            <button onClick={() => openTab({ title: `Untitled-${tabs.length + 1}.kt`, code: 'fun main() {\n    \n}\n' })} className="mb-1 rounded p-1 text-muted hover:bg-card hover:text-fg cursor-pointer" aria-label="New tab" title="New tab"><Plus size={14} /></button>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
            <Button variant="primary" size="sm" onClick={run} disabled={running || !canRun || isAndroidOnly} title={!canRun ? 'Kotlin compiler not available' : isAndroidOnly ? 'Android-only code cannot run on the JVM' : 'Run (Ctrl+Enter)'}>
              <Play size={13} /> {running ? 'Running…' : 'Run'}
            </Button>
            <Button size="sm" onClick={() => { setSaveTitle(active.title.replace(/\.kt$/, '')); setSaveOpen(true) }}><Save size={13} /> {active.snippetId ? 'Update snippet' : 'Save snippet'}</Button>
            <Button size="sm" onClick={copy}>{copied ? <Check size={13} className="text-success" /> : <Copy size={13} />} Copy</Button>
            <Button size="sm" onClick={() => update({ code: active.original })} disabled={!dirty} title="Revert to the code this tab was opened with"><RotateCcw size={13} /> Reset</Button>
            {example && <Badge tone={example.runnable === false ? 'muted' : 'primary'}>{example.category}{example.runnable === false ? ' · Android-only' : example.runnable === 'coroutines' ? ' · needs coroutines' : ''}</Badge>}
            {active.snippetId && <Badge tone="muted">saved snippet</Badge>}
          </div>
          {example && <div className="border-b border-border px-4 py-2 text-xs text-muted">{example.description}</div>}
          <CodeEditor value={active.code} onChange={(code) => update({ code })} height="62vh" markers={markers} onRun={run} className="rounded-none border-0" />
        </Card>

        <Card className="flex min-h-[300px] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <Tabs value={panel} onChange={setPanel} tabs={[{ value: 'output', label: 'Output' }, { value: 'input', label: 'Program input (stdin)' }]} />
            {result && panel === 'output' && <Button size="sm" variant="ghost" onClick={() => setResults((c) => ({ ...c, [active.id]: null }))}>Clear</Button>}
          </div>
          <div className="flex-1 overflow-y-auto">
            {panel === 'output' ? (
              <>
                <OutputPanel result={result} running={running} expected={example?.expectedOutput} />
                {example?.expectedOutput && !result && (
                  <div className="px-3 pb-3">
                    <div className="mb-1 text-[10px] uppercase tracking-wide text-muted">Expected output</div>
                    <pre className="whitespace-pre-wrap rounded-md border border-border bg-code p-2.5 font-mono text-xs text-muted">{example.expectedOutput}</pre>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2 p-3">
                <p className="text-xs text-muted">Text passed to the program’s standard input — read it with <code className="font-mono">readln()</code> / <code className="font-mono">readlnOrNull()</code>.</p>
                <Textarea rows={12} value={active.stdin} onChange={(e) => update({ stdin: e.target.value })} className="font-mono text-xs" placeholder={'3\n1 2 3'} />
              </div>
            )}
          </div>
        </Card>
      </div>

      <Dialog open={examplesOpen} onOpenChange={setExamplesOpen}>
        <DialogContent title="Examples" description="Each opens in a new tab. Examples marked Android-only are illustrative." wide>
          <div className="grid gap-2 sm:grid-cols-2">
            {playgroundExamples.map((e: PlaygroundExample) => (
              <button key={e.id} onClick={() => { openTab({ title: `${e.title}.kt`, code: e.code, exampleId: e.id }); setExamplesOpen(false) }}
                className="rounded-lg border border-border p-3 text-left hover:border-primary/50 hover:bg-card-2 cursor-pointer">
                <div className="mb-1 flex items-center gap-2"><Badge tone="primary">{e.category}</Badge>{e.runnable === false && <Badge tone="muted">Android-only</Badge>}{e.runnable === 'coroutines' && <Badge tone="muted">coroutines</Badge>}</div>
                <div className="text-sm font-medium">{e.title}</div>
                <div className="mt-1 line-clamp-2 text-xs text-muted">{e.description}</div>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={snippetsOpen} onOpenChange={setSnippetsOpen}>
        <DialogContent title="My snippets" description="Saved in this browser. Included in data export." wide>
          {snippets.length === 0 ? <Empty icon={<FilePlus2 size={22} />} title="No snippets yet">Use “Save snippet” in the playground toolbar.</Empty> : (
            <div className="space-y-2">
              {snippets.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{s.title}</div>
                    <div className="text-xs text-muted">{s.code.split('\n').length} lines · updated {relativeTime(s.updatedAt)}</div>
                  </div>
                  <Button size="sm" onClick={() => { openTab({ title: s.title.endsWith('.kt') ? s.title : `${s.title}.kt`, code: s.code, snippetId: s.id }); setSnippetsOpen(false) }}>Open</Button>
                  <Button size="icon" variant="ghost" onClick={() => deleteSnippet(s.id)} aria-label={`Delete ${s.title}`}><Trash2 size={14} /></Button>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent title={active.snippetId ? 'Update snippet' : 'Save snippet'}>
          <form onSubmit={(e) => { e.preventDefault(); doSave() }} className="space-y-3">
            <Input autoFocus value={saveTitle} onChange={(e) => setSaveTitle(e.target.value)} placeholder="Snippet name" aria-label="Snippet name" />
            <div className="flex justify-end gap-2"><Button onClick={() => setSaveOpen(false)}>Cancel</Button><Button type="submit" variant="primary">Save</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
