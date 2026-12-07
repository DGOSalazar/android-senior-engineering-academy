/**
 * All progress metrics are derived from the learner's real activity stored locally.
 * Nothing here is hardcoded: an untouched profile yields zeros and "Not Started".
 */
import type { AppData } from '@/store/useStore'
import type { Flashcard, Lesson, ModuleId } from '@/content/types'
import { allLessons, modules, flashcards as builtinCards, interviewQuestions, challenges } from '@/content'
import { isDue, isLearned, retentionRate } from './srs'
import { addDays, dayKey } from './utils'

export type MasteryLevel = 'Not Started' | 'Learning' | 'Practicing' | 'Proficient' | 'Interview Ready'
export const MASTERY_LEVELS: MasteryLevel[] = ['Not Started', 'Learning', 'Practicing', 'Proficient', 'Interview Ready']

export interface ModuleMastery {
  moduleId: ModuleId
  title: string
  score: number // 0..1
  level: MasteryLevel
  hasActivity: boolean
  parts: {
    lessons: { done: number; total: number; score: number }
    assessment: { score: number | null; quizzes: number; answered: number }
    flashcards: { score: number; seen: number; total: number }
    challenges: { score: number | null; solved: number; total: number }
  }
}

export function levelFor(score: number, hasActivity: boolean): MasteryLevel {
  if (!hasActivity) return 'Not Started'
  if (score < 0.3) return 'Learning'
  if (score < 0.55) return 'Practicing'
  if (score < 0.8) return 'Proficient'
  return 'Interview Ready'
}

export function allCards(data: Pick<AppData, 'customFlashcards'>): Flashcard[] {
  return [...builtinCards, ...data.customFlashcards]
}

function questionScore(data: AppData, id: string): number | null {
  const attempts = data.questions[id]
  if (!attempts?.length) return null
  const last = attempts[attempts.length - 1].result
  return last === 'correct' ? 1 : last === 'partial' ? 0.5 : 0
}

export function moduleMastery(data: AppData, moduleId: ModuleId): ModuleMastery {
  const mod = modules.find((m) => m.id === moduleId)!
  const lessons = mod.lessons
  const done = lessons.filter((l) => data.lessons[l.id]?.status === 'completed').length
  const lessonScore = lessons.length ? done / lessons.length : 0

  const quizScores = lessons.map((l) => data.lessons[l.id]?.quizBest).filter((x): x is number => x !== undefined)
  const qScores = interviewQuestions.filter((q) => q.moduleId === moduleId).map((q) => questionScore(data, q.id)).filter((x): x is number => x !== null)
  const assessParts: number[] = []
  if (quizScores.length) assessParts.push(avg(quizScores))
  if (qScores.length) assessParts.push(avg(qScores))
  const assessment = assessParts.length ? avg(assessParts) : null

  const cards = allCards(data).filter((c) => c.moduleId === moduleId)
  const seen = cards.filter((c) => data.cards[c.id]).length
  const cardScore = cards.length ? avg(cards.map((c) => Math.min(1, (data.cards[c.id]?.interval ?? 0) / 7))) : 0

  const modChallenges = challenges.filter((c) => c.moduleId === moduleId)
  const solved = modChallenges.filter((c) => data.challenges[c.id]?.solved).length
  const challengeScore = modChallenges.length ? solved / modChallenges.length : null

  // Weighted blend; weight of a missing component (no challenges in the module) is redistributed.
  const weighted: [number, number][] = [[lessonScore, 0.4], [assessment ?? 0, 0.3], [cardScore, 0.15]]
  if (challengeScore !== null) weighted.push([challengeScore, 0.15])
  const wsum = weighted.reduce((a, [, w]) => a + w, 0)
  const score = weighted.reduce((a, [v, w]) => a + v * w, 0) / wsum

  const hasActivity =
    lessons.some((l) => data.lessons[l.id]) || seen > 0 || qScores.length > 0 ||
    modChallenges.some((c) => (data.challenges[c.id]?.attempts ?? 0) > 0 || data.challenges[c.id]?.solved)

  return {
    moduleId, title: mod.title, score, level: levelFor(score, hasActivity), hasActivity,
    parts: {
      lessons: { done, total: lessons.length, score: lessonScore },
      assessment: { score: assessment, quizzes: quizScores.length, answered: qScores.length },
      flashcards: { score: cardScore, seen, total: cards.length },
      challenges: { score: challengeScore, solved, total: modChallenges.length },
    },
  }
}

export function allMastery(data: AppData): ModuleMastery[] {
  return modules.map((m) => moduleMastery(data, m.id))
}

/** Interview readiness: mean module mastery, core modules (1–4) weighted double. */
export function interviewReadiness(data: AppData, mastery = allMastery(data)): number {
  const core: ModuleId[] = ['kotlin', 'coroutines', 'architecture', 'compose']
  let s = 0
  let w = 0
  for (const m of mastery) {
    const weight = core.includes(m.moduleId) ? 2 : 1
    s += m.score * weight
    w += weight
  }
  return w ? s / w : 0
}

export function avg(xs: number[]) {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0
}

export function activeDays(data: AppData): Set<string> {
  const days = new Set<string>()
  for (const a of data.activity) days.add(dayKey(new Date(a.at)))
  for (const [d, s] of Object.entries(data.studySeconds)) if (s >= 60) days.add(d)
  return days
}

/** Consecutive days with activity ending today (or yesterday, so the streak isn't lost before you study today). */
export function streak(data: AppData, today = dayKey()): { current: number; best: number; activeToday: boolean } {
  const days = activeDays(data)
  const activeToday = days.has(today)
  let cur = 0
  let d = activeToday ? today : addDays(today, -1)
  while (days.has(d)) { cur++; d = addDays(d, -1) }
  const sorted = [...days].sort()
  let best = 0
  let run = 0
  let prev = ''
  for (const day of sorted) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    prev = day
  }
  return { current: cur, best, activeToday }
}

export const NEW_CARDS_PER_DAY = 15

export function cardStats(data: Pick<AppData, 'cards' | 'customFlashcards'>, today = dayKey()) {
  const cards = allCards(data)
  const seen = cards.filter((c) => data.cards[c.id])
  const due = seen.filter((c) => isDue(data.cards[c.id], today))
  const unseen = cards.filter((c) => !data.cards[c.id])
  const newToday = Object.values(data.cards).filter((s) => s.history[0]?.d === today).length
  const newAvailable = Math.max(0, NEW_CARDS_PER_DAY - newToday)
  const learned = seen.filter((c) => isLearned(data.cards[c.id])).length
  const difficult = seen.filter((c) => {
    const s = data.cards[c.id]
    return s.lapses >= 2 || s.ease < 2.0
  })
  const retention30 = retentionRate(Object.values(data.cards), addDays(today, -30))
  return { total: cards.length, seen: seen.length, due, unseen, newAvailable, learned, difficult, retention30 }
}

export function upcomingReviews(data: AppData, days = 7, today = dayKey()) {
  const out: { day: string; count: number }[] = []
  for (let i = 1; i <= days; i++) {
    const d = addDays(today, i)
    out.push({ day: d, count: Object.values(data.cards).filter((s) => s.due === d).length })
  }
  return out
}

export function weeklyStudy(data: AppData, today = dayKey()) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6)
    const [y, m, day] = d.split('-').map(Number)
    return { day: d, label: new Date(y, m - 1, day).toLocaleDateString(undefined, { weekday: 'short' }), minutes: Math.round((data.studySeconds[d] ?? 0) / 60) }
  })
}

/** Weekly recall rate of reviewed cards over the last `weeks` weeks (null = no reviews that week). */
export function retentionSeries(data: AppData, weeks = 8, today = dayKey()) {
  const out: { week: string; retention: number | null; reviews: number }[] = []
  for (let w = weeks - 1; w >= 0; w--) {
    const end = addDays(today, -7 * w)
    const start = addDays(end, -6)
    let total = 0
    let ok = 0
    for (const s of Object.values(data.cards)) {
      s.history.forEach((h, i) => {
        if (i === 0 || h.d < start || h.d > end) return
        total++
        if (h.g !== 'again') ok++
      })
    }
    out.push({ week: start.slice(5), retention: total ? Math.round((ok / total) * 100) : null, reviews: total })
  }
  return out
}

/** Concepts whose latest interview answer was not correct, most-missed first. */
export function weakConcepts(data: AppData) {
  const misses: Record<string, { concept: string; moduleId: ModuleId; misses: number; lessonId?: string }> = {}
  for (const q of interviewQuestions) {
    const attempts = data.questions[q.id]
    if (!attempts?.length) continue
    const bad = attempts.filter((a) => a.result !== 'correct').length
    const last = attempts[attempts.length - 1].result
    if (last === 'correct') continue
    const key = `${q.moduleId}:${q.concept}`
    misses[key] ??= { concept: q.concept, moduleId: q.moduleId, misses: 0, lessonId: q.lessonId }
    misses[key].misses += bad
  }
  return Object.values(misses).sort((a, b) => b.misses - a.misses)
}

export function recommendedLesson(data: AppData): Lesson | undefined {
  // Continue the most recently touched in-progress lesson first.
  const inProgress = Object.entries(data.lessons)
    .filter(([, p]) => p.status === 'in-progress')
    .sort((a, b) => b[1].startedAt.localeCompare(a[1].startedAt))
  const current = inProgress.map(([id]) => allLessons.find((l) => l.id === id)).find(Boolean)
  if (current) return current
  // Otherwise the next incomplete lesson after the last completed one, falling back to the first incomplete.
  const lastDone = Object.entries(data.lessons)
    .filter(([, p]) => p.completedAt)
    .sort((a, b) => (b[1].completedAt ?? '').localeCompare(a[1].completedAt ?? ''))[0]
  if (lastDone) {
    const idx = allLessons.findIndex((l) => l.id === lastDone[0])
    const after = allLessons.slice(idx + 1).find((l) => data.lessons[l.id]?.status !== 'completed')
    if (after) return after
  }
  return allLessons.find((l) => data.lessons[l.id]?.status !== 'completed')
}

export interface Recommendation { title: string; reason: string; href: string }

export function recommendations(data: AppData, mastery = allMastery(data)): Recommendation[] {
  const recs: Recommendation[] = []
  const cs = cardStats(data)
  if (cs.due.length) recs.push({ title: `Review ${cs.due.length} due flashcard${cs.due.length > 1 ? 's' : ''}`, reason: 'Spaced repetition works best when reviews happen on the due date.', href: '/flashcards' })
  const next = recommendedLesson(data)
  if (next) recs.push({ title: `Continue: ${next.title}`, reason: data.lessons[next.id] ? 'You started this lesson and have not finished it.' : 'Next lesson in the learning path.', href: `/lesson/${next.id}` })
  for (const w of weakConcepts(data).slice(0, 3)) {
    recs.push({
      title: `Revisit "${w.concept}"`,
      reason: `Your last interview answer on this concept was not fully correct (${w.misses} miss${w.misses > 1 ? 'es' : ''}).`,
      href: w.lessonId ? `/lesson/${w.lessonId}` : `/interview?module=${w.moduleId}`,
    })
  }
  const active = mastery.filter((m) => m.hasActivity).sort((a, b) => a.score - b.score)
  const weakest = active[0]
  if (weakest && weakest.score < 0.55) {
    if (weakest.parts.challenges.total > weakest.parts.challenges.solved && weakest.parts.challenges.score !== null && weakest.parts.challenges.score < 0.5)
      recs.push({ title: `Solve a ${weakest.title} challenge`, reason: `Hands-on practice is your weakest component in ${weakest.title}.`, href: `/challenges?module=${weakest.moduleId}` })
    if (weakest.parts.assessment.answered < 3)
      recs.push({ title: `Practice ${weakest.title} interview questions`, reason: 'Few answered questions in your weakest active module.', href: `/interview?module=${weakest.moduleId}` })
  }
  const ready = mastery.filter((m) => m.level === 'Proficient' || m.level === 'Interview Ready')
  if (ready.length >= 2 && !data.simulations.length)
    recs.push({ title: 'Run an interview simulation', reason: 'You are proficient in several modules — test yourself under time pressure.', href: '/interview/simulation' })
  return recs.slice(0, 6)
}
