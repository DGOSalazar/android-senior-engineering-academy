/**
 * Simplified SM-2 spaced repetition.
 *
 * Grades map to SM-2 quality: Again=1, Hard=3, Good=4, Easy=5.
 * - Again resets the repetition count, keeps the card due today (relearning) and lowers ease.
 * - Hard grows the interval slowly (×1.2) and lowers ease by 0.15.
 * - Good follows classic SM-2 (1d → 6d → interval × ease).
 * - Easy adds a 1.3 bonus and raises ease by 0.15.
 */
import { addDays, dayKey } from './utils'

export type Grade = 'again' | 'hard' | 'good' | 'easy'

export interface CardState {
  ease: number
  interval: number // days
  reps: number
  lapses: number
  due: string // YYYY-MM-DD
  lastReviewed?: string
  history: { d: string; g: Grade }[]
}

export const MIN_EASE = 1.3
export const DEFAULT_EASE = 2.5

export function newCardState(today = dayKey()): CardState {
  return { ease: DEFAULT_EASE, interval: 0, reps: 0, lapses: 0, due: today, history: [] }
}

export function review(state: CardState | undefined, grade: Grade, today = dayKey()): CardState {
  const s = state ?? newCardState(today)
  let { ease, interval, reps, lapses } = s
  switch (grade) {
    case 'again':
      reps = 0
      lapses += s.reps > 0 ? 1 : 0
      interval = 0
      ease = Math.max(MIN_EASE, ease - 0.2)
      break
    case 'hard':
      reps += 1
      interval = reps === 1 ? 1 : Math.max(interval + 1, Math.round(interval * 1.2))
      ease = Math.max(MIN_EASE, ease - 0.15)
      break
    case 'good':
      reps += 1
      interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(interval * ease)
      break
    case 'easy':
      reps += 1
      interval = reps === 1 ? 4 : reps === 2 ? 8 : Math.round(interval * ease * 1.3)
      ease = ease + 0.15
      break
  }
  return {
    ease: Number(ease.toFixed(2)),
    interval,
    reps,
    lapses,
    due: addDays(today, interval),
    lastReviewed: today,
    history: [...s.history, { d: today, g: grade }].slice(-50),
  }
}

/** Preview the next interval for each grade (shown on the review buttons). */
export function previewIntervals(state: CardState | undefined, today = dayKey()): Record<Grade, number> {
  return {
    again: review(state, 'again', today).interval,
    hard: review(state, 'hard', today).interval,
    good: review(state, 'good', today).interval,
    easy: review(state, 'easy', today).interval,
  }
}

export function isDue(state: CardState | undefined, today = dayKey()): boolean {
  return !state || state.due <= today
}

/** A card counts as "learned" once it has graduated to an interval of 7+ days. */
export function isLearned(state: CardState | undefined): boolean {
  return !!state && state.interval >= 7
}

/** Share of reviews of already-seen cards that were not "again", over a trailing window. */
export function retentionRate(states: CardState[], sinceDay: string): number | null {
  let total = 0
  let recalled = 0
  for (const s of states) {
    s.history.forEach((h, i) => {
      if (i === 0 || h.d < sinceDay) return // first-ever view is learning, not recall
      total += 1
      if (h.g !== 'again') recalled += 1
    })
  }
  return total === 0 ? null : recalled / total
}
