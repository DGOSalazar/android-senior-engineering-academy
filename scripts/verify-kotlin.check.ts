/**
 * Compile-checks every piece of runnable Kotlin in the curriculum with the local toolchain:
 *  - lesson examples marked runnable (+ runnable real-world snippets and exercise solutions with a main)
 *  - runnable playground examples (stdout must match expectedOutput when given)
 *  - every challenge solution wrapped in its generated test harness (all tests must PASS)
 *  - every challenge starter wrapped in its harness (must compile)
 *
 * Run with `npm run verify:kotlin`. Needs kotlinc + java (same detection as the in-app runner)
 * and kotlinx-coroutines-core-jvm in kotlin-libs/. Each unit gets its own package so everything
 * compiles in a single kotlinc pass; files with errors are reported and dropped, then the rest recompile.
 */
import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { allLessons, playgroundExamples, challenges } from '../src/content'
import { buildHarness, MARK } from '../src/lib/harness'
import { libsDir, listJars, quote, toolchain } from '../server/kotlinRunner'

interface Unit { id: string; kind: 'example' | 'exercise' | 'playground' | 'solution' | 'starter'; code: string; expected?: string; tests?: number }

function collectUnits(): Unit[] {
  const units: Unit[] = []
  for (const l of allLessons) {
    ;(l.examples ?? []).forEach((e, i) => { if (e.runnable) units.push({ id: `${l.id}#ex${i}`, kind: 'example', code: e.code }) })
    if (l.realWorld?.code?.runnable) units.push({ id: `${l.id}#realWorld`, kind: 'example', code: l.realWorld.code.code })
    if (l.exercise?.solution && /fun main\s*\(/.test(l.exercise.solution)) units.push({ id: `${l.id}#exerciseSolution`, kind: 'exercise', code: l.exercise.solution })
  }
  for (const p of playgroundExamples) if (p.runnable) units.push({ id: p.id, kind: 'playground', code: p.code, expected: p.expectedOutput })
  for (const c of challenges) {
    units.push({ id: `${c.id}#solution`, kind: 'solution', code: buildHarness(c, c.solution), tests: c.tests.length })
    units.push({ id: `${c.id}#starter`, kind: 'starter', code: buildHarness(c, c.starterCode), tests: c.tests.length })
  }
  return units
}

/** Insert `package pN` after any leading @file: annotations. */
function withPackage(code: string, pkg: string) {
  const lines = code.split('\n')
  let k = 0
  while (k < lines.length && (lines[k].startsWith('@file:') || lines[k].trim() === '')) k++
  lines.splice(k, 0, `package ${pkg}`)
  return lines.join('\n')
}

const norm = (s: string) => s.replace(/\r\n/g, '\n').trim().split('\n').map((l) => l.trimEnd()).join('\n')

describe('Kotlin content', () => {
  it('compiles and runs every runnable unit', () => {
    const root = resolve(__dirname, '..')
    const tc = toolchain(true)
    if (!tc.kotlinc || !tc.java) throw new Error('kotlinc and java are required — see README "Enabling Kotlin execution".')
    const jars = listJars(root).map((j) => join(libsDir(root), j))
    if (!jars.some((j) => j.includes('kotlinx-coroutines-core'))) throw new Error('kotlinx-coroutines-core-jvm jar missing from kotlin-libs/.')
    const sep = process.platform === 'win32' ? ';' : ':'

    const units = collectUnits()
    const only = process.env.ONLY?.split(',')
    const work = join(tmpdir(), 'asea-verify-kotlin')
    rmSync(work, { recursive: true, force: true })
    mkdirSync(work, { recursive: true })

    const active = new Map<string, number>() // file name -> unit index
    units.forEach((u, i) => {
      if (only && !only.includes(u.id)) return
      const file = `M${i}.kt`
      writeFileSync(join(work, file), withPackage(u.code, `p${i}`), 'utf8')
      active.set(file, i)
    })

    const failures: string[] = []
    const jar = join(work, 'out.jar')
    while (active.size) {
      const args = [...active.keys(), '-cp', jars.join(sep), '-nowarn', '-include-runtime', '-d', jar]
      const r = spawnSync(quote(tc.kotlinc), args.map(quote), { cwd: work, shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
      if (r.status === 0) break
      const bad = new Map<string, string[]>()
      for (const line of `${r.stderr}\n${r.stdout}`.split(/\r?\n/)) {
        const m = line.match(/(M\d+\.kt):(\d+):\d+: error: (.*)/)
        if (m && active.has(m[1])) bad.set(m[1], [...(bad.get(m[1]) ?? []), `line ${Number(m[2]) - 1}: ${m[3]}`])
      }
      if (!bad.size) throw new Error(`kotlinc failed without parseable errors:\n${r.stderr?.slice(-3000)}`)
      for (const [file, errs] of bad) {
        failures.push(`[compile] ${units[active.get(file)!].id}\n    ${errs.slice(0, 3).join('\n    ')}`)
        active.delete(file)
      }
    }

    let ok = 0
    for (const [, i] of active) {
      const u = units[i]
      if (u.kind === 'starter') { ok++; continue }
      const r = spawnSync(tc.java, ['-Xmx256m', '-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-cp', [jar, ...jars].join(sep), `p${i}.M${i}Kt`], { encoding: 'utf8', timeout: 30_000 })
      if (r.error || r.signal) { failures.push(`[run] ${u.id}: ${r.error?.message ?? r.signal}`); continue }
      if (u.kind === 'solution') {
        const lines = r.stdout.split(/\r?\n/).filter((l) => l.startsWith(`${MARK}|`))
        const bad = lines.filter((l) => !l.includes('|PASS|'))
        if (r.status !== 0 || bad.length || lines.length !== u.tests)
          failures.push(`[tests] ${u.id}: ${lines.length - bad.length}/${u.tests} passed\n    ${[...bad, r.stderr.slice(-300)].filter(Boolean).join('\n    ')}`)
        else ok++
        continue
      }
      if (r.status !== 0) { failures.push(`[run] ${u.id}: exit ${r.status}\n    ${r.stderr.slice(-400)}`); continue }
      if (u.expected !== undefined && norm(r.stdout) !== norm(u.expected)) {
        failures.push(`[output] ${u.id}\n  expected:\n${u.expected}\n  actual:\n${r.stdout}`)
        continue
      }
      ok++
    }
    rmSync(work, { recursive: true, force: true })

    const total = only ? units.filter((u) => only.includes(u.id)).length : units.length
    console.log(`Kotlin verification: ${ok}/${total} units OK`)
    expect(failures, failures.join('\n\n')).toEqual([])
  }, 900_000)
})
