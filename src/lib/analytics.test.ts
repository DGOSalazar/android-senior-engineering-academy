import { describe, expect, it } from 'vitest'
import { initialData, type AppData } from '@/store/useStore'
import { allMastery, interviewReadiness, levelFor, moduleMastery, streak, cardStats } from './analytics'
import { modules } from '@/content'

const empty = (): AppData => JSON.parse(JSON.stringify(initialData))

describe('analytics', () => {
  it('a fresh profile has zero progress and Not Started everywhere', () => {
    const d = empty()
    expect(allMastery(d).every((m) => m.level === 'Not Started' && m.score === 0)).toBe(true)
    expect(interviewReadiness(d)).toBe(0)
    expect(streak(d).current).toBe(0)
    expect(cardStats(d).due).toHaveLength(0)
  })
  it('completing every lesson in a module yields 40% (+redistribution) mastery', () => {
    const d = empty()
    const m = modules.find((x) => x.id === 'leadership')!
    for (const l of m.lessons) d.lessons[l.id] = { status: 'completed', startedAt: '2026-01-01', completedAt: '2026-01-01', quizAttempts: 0 }
    const mm = moduleMastery(d, 'leadership')
    expect(mm.parts.lessons.score).toBe(1)
    expect(mm.score).toBeGreaterThan(0.39)
    expect(mm.level).toBe('Practicing')
  })
  it('levels map thresholds', () => {
    expect(levelFor(0.1, true)).toBe('Learning')
    expect(levelFor(0.6, true)).toBe('Proficient')
    expect(levelFor(0.9, true)).toBe('Interview Ready')
  })
  it('streak counts consecutive days', () => {
    const d = empty()
    d.studySeconds = { '2026-03-01': 600, '2026-03-02': 600, '2026-03-03': 600, '2026-02-20': 600 }
    expect(streak(d, '2026-03-03')).toEqual({ current: 3, best: 3, activeToday: true })
    expect(streak(d, '2026-03-04').current).toBe(3)
    expect(streak(d, '2026-03-05').current).toBe(0)
  })
})
