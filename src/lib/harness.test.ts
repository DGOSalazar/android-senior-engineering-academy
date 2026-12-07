import { describe, expect, it } from 'vitest'
import { buildHarness, definesMain, parseTestOutput } from './harness'
import { challenges } from '@/content'

describe('harness', () => {
  it('generates a main with one block per test', () => {
    const c = challenges[0]
    const code = buildHarness(c, c.starterCode)
    expect(code).toContain('fun main()')
    expect(code.match(/__report\(\d+/g)?.length).toBe(c.tests.length)
  })
  it('wraps coroutine challenges in runBlocking', () => {
    const c = challenges.find((x) => x.needsCoroutines)!
    expect(buildHarness(c, c.starterCode)).toContain('kotlinx.coroutines.runBlocking {')
  })
  it('parses pass/fail/error lines and keeps user output', () => {
    const out = 'hello\n__TEST__|0|PASS|[0, 1]\n__TEST__|1|FAIL|a\\nb\n__TEST__|2|ERROR|java.lang.Boom'
    const { results, userOutput } = parseTestOutput(out, 4)
    expect(results.map((r) => r.status)).toEqual(['pass', 'fail', 'error', 'missing'])
    expect(results[1].actual).toBe('a\nb')
    expect(userOutput).toBe('hello')
  })
  it('detects a user-defined main', () => {
    expect(definesMain('fun main() {}')).toBe(true)
    expect(definesMain('fun mainly() {}')).toBe(false)
  })
  it('no challenge starter code defines main', () => {
    for (const c of challenges) expect(definesMain(c.starterCode), c.id).toBe(false)
  })
})
