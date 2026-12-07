/**
 * Local Kotlin execution service.
 *
 * Runs as Vite middleware (dev + preview). It shells out to a locally installed
 * `kotlinc` and `java`. Nothing is sent to any remote service. If no compiler is
 * found, /api/kotlin/status reports `available: false` and the UI degrades to an
 * editor-only experience — it never fakes a compilation result.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'

const IS_WIN = process.platform === 'win32'
const COMPILE_TIMEOUT_MS = 180_000
const RUN_TIMEOUT_MS = 15_000
const MAX_OUTPUT = 64 * 1024
const MAX_CODE = 100 * 1024

interface Toolchain {
  kotlinc: string | null
  java: string | null
  kotlinVersion: string | null
}

function which(bin: string): string | null {
  const r = spawnSync(IS_WIN ? 'where' : 'which', [bin], { encoding: 'utf8' })
  if (r.status !== 0) return null
  const first = r.stdout.split(/\r?\n/).find((l) => l.trim().length > 0)
  return first ? first.trim() : null
}

function findKotlinc(): string | null {
  const exe = IS_WIN ? 'kotlinc.bat' : 'kotlinc'
  if (process.env.KOTLINC && existsSync(process.env.KOTLINC)) return process.env.KOTLINC
  if (process.env.KOTLIN_HOME) {
    const p = join(process.env.KOTLIN_HOME, 'bin', exe)
    if (existsSync(p)) return p
  }
  const onPath = which(IS_WIN ? 'kotlinc.bat' : 'kotlinc') ?? which('kotlinc')
  if (onPath) return onPath
  // Common user-level install locations (no PATH change required).
  const home = process.env.USERPROFILE ?? process.env.HOME ?? ''
  const candidates = [
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Programs', 'kotlinc', 'bin', exe),
    home && join(home, '.local', 'kotlinc', 'bin', exe),
    home && join(home, '.sdkman', 'candidates', 'kotlin', 'current', 'bin', exe),
  ].filter(Boolean) as string[]
  return candidates.find((p) => existsSync(p)) ?? null
}

function findJava(): string | null {
  if (process.env.JAVA_HOME) {
    const p = join(process.env.JAVA_HOME, 'bin', IS_WIN ? 'java.exe' : 'java')
    if (existsSync(p)) return p
  }
  return which('java')
}

let cached: Toolchain | null = null
export function toolchain(refresh = false): Toolchain {
  if (cached && !refresh) return cached
  const kotlinc = findKotlinc()
  const java = findJava()
  let kotlinVersion: string | null = null
  if (kotlinc) {
    const r = spawnSync(quote(kotlinc), ['-version'], { encoding: 'utf8', shell: true, timeout: 60_000 })
    const text = `${r.stdout ?? ''}${r.stderr ?? ''}`
    const m = text.match(/kotlinc-jvm\s+([\w.\-]+)/i) ?? text.match(/(\d+\.\d+\.\d+)/)
    kotlinVersion = m ? m[1] : null
  }
  cached = { kotlinc, java, kotlinVersion }
  return cached
}

export function quote(s: string): string {
  return /[\s&()]/.test(s) ? `"${s}"` : s
}

export function libsDir(root: string) {
  return resolve(root, 'kotlin-libs')
}

export function listJars(root: string): string[] {
  const dir = libsDir(root)
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => f.endsWith('.jar'))
}

interface ProcResult {
  stdout: string
  stderr: string
  code: number | null
  timedOut: boolean
  ms: number
}

function runProc(cmd: string, args: string[], cwd: string, timeoutMs: number, stdin?: string): Promise<ProcResult> {
  return new Promise((done) => {
    const started = Date.now()
    const child = spawn(quote(cmd), args.map(quote), { cwd, shell: true, windowsHide: true })
    let stdout = ''
    let stderr = ''
    let timedOut = false
    child.stdin.on('error', () => undefined)
    child.stdin.end(stdin ?? '')
    const cap = (cur: string, chunk: Buffer) =>
      cur.length >= MAX_OUTPUT ? cur : (cur + chunk.toString('utf8')).slice(0, MAX_OUTPUT)
    child.stdout.on('data', (c: Buffer) => (stdout = cap(stdout, c)))
    child.stderr.on('data', (c: Buffer) => (stderr = cap(stderr, c)))
    const timer = setTimeout(() => {
      timedOut = true
      if (IS_WIN && child.pid) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'])
      else child.kill('SIGKILL')
    }, timeoutMs)
    child.on('close', (code) => {
      clearTimeout(timer)
      done({ stdout, stderr, code, timedOut, ms: Date.now() - started })
    })
    child.on('error', (err) => {
      clearTimeout(timer)
      done({ stdout, stderr: stderr + String(err), code: -1, timedOut, ms: Date.now() - started })
    })
  })
}

// Serialize executions: kotlinc is memory hungry and this is a single-user tool.
let queue: Promise<unknown> = Promise.resolve()
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job)
  queue = next.catch(() => undefined)
  return next
}

export interface RunResponse {
  ok: boolean
  phase: 'compile' | 'run' | 'unavailable' | 'invalid'
  stdout: string
  stderr: string
  exitCode: number | null
  timedOut: boolean
  compileMs?: number
  runMs?: number
}

async function compileAndRun(root: string, code: string, stdin = ''): Promise<RunResponse> {
  const tc = toolchain()
  if (!tc.kotlinc || !tc.java) {
    return { ok: false, phase: 'unavailable', stdout: '', stderr: 'kotlinc or java not found', exitCode: null, timedOut: false }
  }
  const work = join(tmpdir(), 'asea-kotlin', `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
  mkdirSync(work, { recursive: true })
  try {
    writeFileSync(join(work, 'Main.kt'), code, 'utf8')
    const jars = listJars(root).map((j) => join(libsDir(root), j))
    const sep = IS_WIN ? ';' : ':'
    const compileArgs = ['Main.kt', '-include-runtime', '-nowarn', '-d', 'out.jar']
    if (jars.length) compileArgs.unshift('-cp', jars.join(sep))
    const c = await runProc(tc.kotlinc, compileArgs, work, COMPILE_TIMEOUT_MS)
    if (c.code !== 0 || c.timedOut) {
      return {
        ok: false, phase: 'compile', stdout: c.stdout,
        stderr: c.timedOut ? `Compilation timed out after ${COMPILE_TIMEOUT_MS / 1000}s` : c.stderr,
        exitCode: c.code, timedOut: c.timedOut, compileMs: c.ms,
      }
    }
    const pkg = code.match(/^\s*package\s+([\w.]+)/m)?.[1]
    const mainClass = pkg ? `${pkg}.MainKt` : 'MainKt'
    const cp = ['out.jar', ...jars].join(sep)
    const r = await runProc(tc.java, ['-Xmx256m', '-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', '-cp', cp, mainClass], work, RUN_TIMEOUT_MS, stdin)
    return {
      ok: r.code === 0 && !r.timedOut, phase: 'run', stdout: r.stdout,
      stderr: r.timedOut ? `${r.stderr}\nProcess killed: exceeded ${RUN_TIMEOUT_MS / 1000}s time limit` : r.stderr,
      exitCode: r.code, timedOut: r.timedOut, compileMs: c.ms, runMs: r.ms,
    }
  } finally {
    try { rmSync(work, { recursive: true, force: true }) } catch { /* ignore */ }
  }
}

function json(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

/** Only accept same-machine requests from this app (blocks cross-site POSTs to localhost). */
function isLocalRequest(req: IncomingMessage): boolean {
  const host = (req.headers.host ?? '').split(':')[0]
  const okHost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]'
  const origin = req.headers.origin
  if (!origin) return okHost
  try {
    const o = new URL(origin).hostname
    return okHost && (o === 'localhost' || o === '127.0.0.1' || o === '[::1]')
  } catch {
    return false
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((done, fail) => {
    let data = ''
    req.on('data', (c: Buffer) => {
      data += c.toString('utf8')
      if (data.length > MAX_CODE * 2) { fail(new Error('payload too large')); req.destroy() }
    })
    req.on('end', () => done(data))
    req.on('error', fail)
  })
}

export function kotlinRunnerPlugin(): Plugin {
  let root = process.cwd()
  const handler = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url ?? ''
    if (!url.startsWith('/api/kotlin/')) return next()
    if (!isLocalRequest(req)) return json(res, 403, { error: 'Local requests only' })

    if (url.startsWith('/api/kotlin/status') && req.method === 'GET') {
      const tc = toolchain(url.includes('refresh=1'))
      const libs = listJars(root)
      return json(res, 200, {
        available: Boolean(tc.kotlinc && tc.java),
        kotlinc: tc.kotlinc, java: tc.java, kotlinVersion: tc.kotlinVersion,
        libs, hasCoroutines: libs.some((l) => l.startsWith('kotlinx-coroutines-core')),
      })
    }
    if (url.startsWith('/api/kotlin/run') && req.method === 'POST') {
      if (!(req.headers['content-type'] ?? '').includes('application/json')) {
        return json(res, 415, { error: 'application/json required' })
      }
      try {
        const body = JSON.parse(await readBody(req)) as { code?: unknown; stdin?: unknown }
        if (typeof body.code !== 'string' || body.code.length === 0 || body.code.length > MAX_CODE) {
          return json(res, 400, { ok: false, phase: 'invalid', stdout: '', stderr: 'Invalid code payload', exitCode: null, timedOut: false })
        }
        const code = body.code
        const stdin = typeof body.stdin === 'string' ? body.stdin.slice(0, MAX_CODE) : ''
        const result = await enqueue(() => compileAndRun(root, code, stdin))
        return json(res, 200, result)
      } catch (e) {
        return json(res, 500, { ok: false, phase: 'invalid', stdout: '', stderr: String(e), exitCode: null, timedOut: false })
      }
    }
    return json(res, 404, { error: 'not found' })
  }
  return {
    name: 'asea-kotlin-runner',
    configResolved(config) { root = config.root },
    configureServer(server) { server.middlewares.use(handler) },
    configurePreviewServer(server) { server.middlewares.use(handler) },
  }
}
