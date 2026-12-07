/**
 * Challenge test harness: appends a generated `main` to the learner's code that evaluates
 * each test's call expression, compares it with the expected expression (==) and prints a
 * machine-readable line. The output is parsed back into per-test results.
 */
import type { Challenge } from '@/content/types'

export interface TestResult {
  index: number
  status: 'pass' | 'fail' | 'error' | 'missing'
  actual?: string
}

export const MARK = '__TEST__'

export function definesMain(code: string): boolean {
  return /\bfun\s+main\s*\(/.test(code)
}

function wrapCall(call: string, coroutines: boolean) {
  return coroutines ? `kotlinx.coroutines.runBlocking { ${call} }` : `(${call})`
}

export function buildHarness(challenge: Challenge, userCode: string): string {
  const coroutines = !!challenge.needsCoroutines
  const tests = challenge.tests
    .map((t, i) => `    run {
        try {
            val a: Any? = ${wrapCall(t.call, coroutines)}
            val e: Any? = (${t.expectedExpr})
            __report(${i}, __eq(a, e), a)
        } catch (t: Throwable) {
            println("${MARK}|${i}|ERROR|" + t.toString().replace("\\n", " "))
        }
    }`)
    .join('\n')
  const support = challenge.support && !userCode.includes(challenge.support.trim().split('\n')[0]) ? `\n${challenge.support}\n` : ''
  return `${userCode}
${support}
// ---- generated test harness ----
fun __show(x: Any?): String = when (x) {
    is IntArray -> x.contentToString()
    is LongArray -> x.contentToString()
    is DoubleArray -> x.contentToString()
    is BooleanArray -> x.contentToString()
    is CharArray -> x.contentToString()
    is Array<*> -> x.contentDeepToString()
    else -> x.toString()
}
fun __eq(a: Any?, e: Any?): Boolean = when {
    a is IntArray && e is IntArray -> a.contentEquals(e)
    a is LongArray && e is LongArray -> a.contentEquals(e)
    a is DoubleArray && e is DoubleArray -> a.contentEquals(e)
    a is BooleanArray && e is BooleanArray -> a.contentEquals(e)
    a is CharArray && e is CharArray -> a.contentEquals(e)
    a is Array<*> && e is Array<*> -> a.contentDeepEquals(e)
    else -> a == e
}
fun __report(i: Int, ok: Boolean, actual: Any?) {
    println("${MARK}|" + i + "|" + (if (ok) "PASS" else "FAIL") + "|" + __show(actual).replace("\\n", "\\\\n"))
}
fun main() {
${tests}
}
`
}

export function parseTestOutput(stdout: string, total: number): { results: TestResult[]; userOutput: string } {
  const results: TestResult[] = Array.from({ length: total }, (_, i) => ({ index: i, status: 'missing' as const }))
  const userLines: string[] = []
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.startsWith(`${MARK}|`)) {
      if (line.length) userLines.push(line)
      continue
    }
    const [, idx, status, ...rest] = line.split('|')
    const i = Number(idx)
    if (!Number.isInteger(i) || i < 0 || i >= total) continue
    results[i] = {
      index: i,
      status: status === 'PASS' ? 'pass' : status === 'FAIL' ? 'fail' : 'error',
      actual: rest.join('|').replace(/\\n/g, '\n'),
    }
  }
  return { results, userOutput: userLines.join('\n') }
}

/** Line offset to map compiler errors in the harness back to the learner's code. */
export function userCodeLineCount(code: string) {
  return code.split('\n').length
}
