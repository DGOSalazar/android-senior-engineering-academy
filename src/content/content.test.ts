import { describe, expect, it } from 'vitest'
import {
  allLessons, lessonById, modules, flashcards, visualCards, designScenarios, playgroundExamples,
  interviewQuestions, challenges,
} from './index'
import type { ModuleId } from './types'

function dupes(ids: string[]) {
  const seen = new Set<string>()
  return ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)))
}

describe('content integrity', () => {
  it('has 12 modules each with lessons', () => {
    expect(modules).toHaveLength(12)
    for (const m of modules) {
      expect(m.lessons.length, m.id).toBeGreaterThan(0)
      for (const l of m.lessons) expect(l.moduleId, l.id).toBe(m.id)
    }
  })

  it('ids are unique across every collection', () => {
    expect(dupes(allLessons.map((l) => l.id))).toEqual([])
    expect(dupes(flashcards.map((c) => c.id))).toEqual([])
    expect(dupes(interviewQuestions.map((q) => q.id))).toEqual([])
    expect(dupes(challenges.map((c) => c.id))).toEqual([])
    expect(dupes(visualCards.map((c) => c.id))).toEqual([])
    expect(dupes(designScenarios.map((c) => c.id))).toEqual([])
    expect(dupes(playgroundExamples.map((c) => c.id))).toEqual([])
  })

  it('lesson references resolve', () => {
    const refs = [
      ...flashcards.map((c) => c.lessonId), ...interviewQuestions.map((q) => q.lessonId), ...visualCards.map((v) => v.lessonId),
    ].filter(Boolean) as string[]
    expect(refs.filter((r) => !lessonById[r])).toEqual([])
  })

  it('quiz answers are valid', () => {
    for (const l of allLessons) for (const q of l.quiz ?? []) {
      expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0)
      expect(q.correctIndex, q.id).toBeLessThan(q.options.length)
    }
    expect(dupes(allLessons.flatMap((l) => (l.quiz ?? []).map((q) => q.id)))).toEqual([])
  })

  it('multiple-choice interview questions have options and a valid answer', () => {
    for (const q of interviewQuestions.filter((x) => x.type === 'multiple-choice')) {
      expect(q.options?.length ?? 0, q.id).toBeGreaterThanOrEqual(2)
      expect(q.correctIndex, q.id).toBeDefined()
      expect(q.correctIndex!, q.id).toBeLessThan(q.options!.length)
    }
  })

  it('related visual cards exist', () => {
    const ids = new Set(visualCards.map((v) => v.id))
    for (const v of visualCards) for (const r of v.related) expect(ids.has(r), `${v.id} -> ${r}`).toBe(true)
  })

  it('major modules have at least 15 flashcards and 15 interview questions', () => {
    const major: ModuleId[] = ['kotlin', 'coroutines', 'architecture', 'compose']
    for (const m of major) {
      expect(flashcards.filter((c) => c.moduleId === m).length, m).toBeGreaterThanOrEqual(15)
      expect(interviewQuestions.filter((q) => q.moduleId === m).length, m).toBeGreaterThanOrEqual(15)
    }
  })

  it('every challenge has tests, hints and a solution', () => {
    for (const c of challenges) {
      expect(c.tests.length, c.id).toBeGreaterThan(0)
      expect(c.hints.length, c.id).toBeGreaterThan(0)
      expect(c.solution.length, c.id).toBeGreaterThan(0)
    }
  })

  it('every module has flashcards and interview questions', () => {
    for (const m of modules) {
      expect(flashcards.some((c) => c.moduleId === m.id), m.id).toBe(true)
      expect(interviewQuestions.some((q) => q.moduleId === m.id), m.id).toBe(true)
    }
  })
})
