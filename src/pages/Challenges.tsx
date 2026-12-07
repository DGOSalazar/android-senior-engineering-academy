import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Circle, CircleDot, Search, Swords } from 'lucide-react'
import { challenges, modules, moduleById } from '@/content'
import type { ChallengeCategory, ChallengeDifficulty, ModuleId } from '@/content/types'
import { useStore } from '@/store/useStore'
import { Badge, Card, Empty, Input, PageHeader, Select, difficultyTone } from '@/components/ui'

type StatusFilter = 'all' | 'solved' | 'unsolved' | 'attempted'

export default function Challenges() {
  const [params, setParams] = useSearchParams()
  const state = useStore((s) => s.challenges)
  const bookmarks = useStore((s) => s.bookmarks)
  const [q, setQ] = useState('')
  const moduleId = (params.get('module') ?? 'all') as ModuleId | 'all'
  const [difficulty, setDifficulty] = useState<ChallengeDifficulty | 'all'>('all')
  const [category, setCategory] = useState<ChallengeCategory | 'all'>('all')
  const [status, setStatus] = useState<StatusFilter>('all')

  const categories = useMemo(() => [...new Set(challenges.map((c) => c.category))], [])
  const moduleIds = useMemo(() => [...new Set(challenges.map((c) => c.moduleId))], [])

  const list = challenges.filter((c) => {
    const st = state[c.id]
    if (moduleId !== 'all' && c.moduleId !== moduleId) return false
    if (difficulty !== 'all' && c.difficulty !== difficulty) return false
    if (category !== 'all' && c.category !== category) return false
    if (status === 'solved' && !st?.solved) return false
    if (status === 'unsolved' && st?.solved) return false
    if (status === 'attempted' && !(st && st.attempts > 0 && !st.solved)) return false
    if (q && !`${c.title} ${c.category} ${c.statement}`.toLowerCase().includes(q.toLowerCase())) return false
    return true
  })
  const solved = challenges.filter((c) => state[c.id]?.solved).length

  return (
    <div>
      <PageHeader
        icon={<Swords className="text-primary" size={22} />}
        title="Coding Challenges"
        subtitle={`${challenges.length} problems: algorithms in Kotlin plus Android-flavoured Kotlin, coroutines, architecture and state-management exercises. ${solved} solved.`}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter challenges…" className="pl-8" aria-label="Filter challenges" />
        </div>
        <Select label="Module" value={moduleId} onChange={(v) => { if (v === 'all') params.delete('module'); else params.set('module', v); setParams(params) }}
          options={[{ value: 'all', label: 'All modules' }, ...moduleIds.map((m) => ({ value: m, label: moduleById[m].title }))]} />
        <Select label="Difficulty" value={difficulty} onChange={setDifficulty} options={[{ value: 'all', label: 'All difficulties' }, ...(['Easy', 'Medium', 'Hard'] as const).map((d) => ({ value: d, label: d }))]} />
        <Select label="Category" value={category} onChange={setCategory} options={[{ value: 'all', label: 'All categories' }, ...categories.map((c) => ({ value: c, label: c }))]} />
        <Select label="Status" value={status} onChange={setStatus} options={[{ value: 'all', label: 'Any status' }, { value: 'unsolved', label: 'Unsolved' }, { value: 'attempted', label: 'Attempted, not solved' }, { value: 'solved', label: 'Solved' }]} />
      </div>
      {list.length === 0 ? <Empty title="No challenges match these filters" /> : (
        <Card className="divide-y divide-border">
          {list.map((c) => {
            const st = state[c.id]
            return (
              <Link key={c.id} to={`/challenges/${c.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-card-2">
                {st?.solved ? <CheckCircle2 size={17} className="text-success" /> : st?.attempts ? <CircleDot size={17} className="text-warning" /> : <Circle size={17} className="text-muted/60" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-medium">{c.title}{bookmarks.includes(`challenge:${c.id}`) && <Badge tone="primary">bookmarked</Badge>}</div>
                  <div className="text-xs text-muted">{moduleById[c.moduleId].title} · {c.category} · {c.tests.length} tests</div>
                </div>
                {st?.solved && !st.verified && <Badge tone="muted">self-reported</Badge>}
                {st?.lastResult && !st.solved && <Badge tone="warning">{st.lastResult.passed}/{st.lastResult.total} passing</Badge>}
                {!!st?.attempts && <span className="hidden text-[11px] text-muted sm:inline">{st.attempts} run{st.attempts > 1 ? 's' : ''}</span>}
                <Badge tone={difficultyTone(c.difficulty)}>{c.difficulty}</Badge>
              </Link>
            )
          })}
        </Card>
      )}
      <p className="mt-3 text-xs text-muted">Modules: {modules.filter((m) => moduleIds.includes(m.id)).map((m) => m.title).join(', ')}.</p>
    </div>
  )
}
