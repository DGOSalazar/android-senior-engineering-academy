import {
  modules, allLessons, flashcards, interviewQuestions, challenges, visualCards, designScenarios, playgroundExamples, moduleById,
} from '@/content'
import type { ModuleId } from '@/content/types'

export type SearchKind = 'Module' | 'Lesson' | 'Flashcard' | 'Question' | 'Challenge' | 'Visual' | 'Design' | 'Example'

export interface SearchDoc {
  id: string
  kind: SearchKind
  title: string
  subtitle: string
  href: string
  moduleId?: ModuleId
  text: string // lowercased searchable body
  titleLc: string
}

function doc(d: Omit<SearchDoc, 'text' | 'titleLc'> & { body: string }): SearchDoc {
  const { body, ...rest } = d
  return { ...rest, titleLc: d.title.toLowerCase(), text: `${d.title} ${d.subtitle} ${body}`.toLowerCase() }
}

let index: SearchDoc[] | null = null

export function searchIndex(): SearchDoc[] {
  if (index) return index
  const modTitle = (id: ModuleId) => moduleById[id]?.title ?? id
  index = [
    ...modules.map((m) => doc({ id: m.id, kind: 'Module', title: m.title, subtitle: `Module ${m.number} · ${m.difficulty}`, href: `/path#${m.id}`, moduleId: m.id, body: `${m.description} ${m.syllabus.join(' ')}` })),
    ...allLessons.map((l) => doc({ id: l.id, kind: 'Lesson', title: l.title, subtitle: modTitle(l.moduleId), href: `/lesson/${l.id}`, moduleId: l.moduleId, body: `${l.subtopics.join(' ')} ${l.objectives.join(' ')} ${l.summary.join(' ')} ${l.concept.slice(0, 1500)}` })),
    ...flashcards.map((c) => doc({ id: c.id, kind: 'Flashcard', title: c.front, subtitle: modTitle(c.moduleId), href: `/flashcards?card=${c.id}`, moduleId: c.moduleId, body: `${c.back} ${c.tags.join(' ')}` })),
    ...interviewQuestions.map((q) => doc({ id: q.id, kind: 'Question', title: q.question, subtitle: `${modTitle(q.moduleId)} · ${q.level} · ${q.concept}`, href: `/interview?q=${q.id}`, moduleId: q.moduleId, body: `${q.concept} ${q.relatedTopics.join(' ')} ${q.expectedAnswer.slice(0, 400)}` })),
    ...challenges.map((c) => doc({ id: c.id, kind: 'Challenge', title: c.title, subtitle: `${c.difficulty} · ${c.category}`, href: `/challenges/${c.id}`, moduleId: c.moduleId, body: c.statement })),
    ...visualCards.map((v) => doc({ id: v.id, kind: 'Visual', title: v.title, subtitle: `${v.type} card · ${modTitle(v.moduleId)}`, href: `/visual/${v.id}`, moduleId: v.moduleId, body: `${v.subtitle} ${v.definition ?? ''} ${v.detail.slice(0, 600)}` })),
    ...designScenarios.map((s) => doc({ id: s.id, kind: 'Design', title: s.title, subtitle: `System design · ${s.difficulty}`, href: `/design-lab/${s.id}`, body: `${s.summary} ${s.components.map((c) => c.name).join(' ')}` })),
    ...playgroundExamples.map((e) => doc({ id: e.id, kind: 'Example', title: e.title, subtitle: `Playground · ${e.category}`, href: `/playground?example=${e.id}`, body: e.description })),
  ]
  return index
}

export function search(query: string, opts: { kinds?: SearchKind[]; moduleId?: ModuleId; limit?: number } = {}): SearchDoc[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const scored: { d: SearchDoc; s: number }[] = []
  for (const d of searchIndex()) {
    if (opts.kinds?.length && !opts.kinds.includes(d.kind)) continue
    if (opts.moduleId && d.moduleId !== opts.moduleId) continue
    let s = 0
    let all = true
    for (const t of terms) {
      if (!d.text.includes(t)) { all = false; break }
      s += d.titleLc.includes(t) ? 10 : 1
      if (d.titleLc.startsWith(t)) s += 5
    }
    if (!all) continue
    if (d.kind === 'Lesson' || d.kind === 'Module') s += 3
    scored.push({ d, s })
  }
  return scored.sort((a, b) => b.s - a.s).slice(0, opts.limit ?? 50).map((x) => x.d)
}
