import { describe, expect, it } from 'vitest'
import { review, newCardState, retentionRate, isDue } from './srs'

describe('SM-2 scheduling', () => {
  const today = '2026-01-10'
  it('good progression is 1 → 6 → interval × ease', () => {
    let s = review(undefined, 'good', today)
    expect(s.interval).toBe(1)
    expect(s.due).toBe('2026-01-11')
    s = review(s, 'good', '2026-01-11')
    expect(s.interval).toBe(6)
    s = review(s, 'good', '2026-01-17')
    expect(s.interval).toBe(15)
  })
  it('again resets and keeps card due today', () => {
    let s = review(undefined, 'good', today)
    s = review(s, 'again', today)
    expect(s.reps).toBe(0)
    expect(s.interval).toBe(0)
    expect(s.lapses).toBe(1)
    expect(isDue(s, today)).toBe(true)
    expect(s.ease).toBeCloseTo(2.3)
  })
  it('ease never drops below 1.3', () => {
    let s = newCardState(today)
    for (let i = 0; i < 20; i++) s = review(s, 'again', today)
    expect(s.ease).toBe(1.3)
  })
  it('retention ignores first exposure', () => {
    const a = review(review(undefined, 'again', today), 'good', today)
    expect(retentionRate([a], '2026-01-01')).toBe(1)
  })
})
