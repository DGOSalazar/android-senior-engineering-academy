/** Client for the local Kotlin runner (Vite middleware in server/kotlinRunner.ts). */
export interface RunnerStatus {
  available: boolean
  kotlinc: string | null
  java: string | null
  kotlinVersion: string | null
  libs: string[]
  hasCoroutines: boolean
}

export interface RunResponse {
  ok: boolean
  phase: 'compile' | 'run' | 'unavailable' | 'invalid' | 'network'
  stdout: string
  stderr: string
  exitCode: number | null
  timedOut: boolean
  compileMs?: number
  runMs?: number
}

/** True on the static GitHub Pages build, where no local Kotlin runner exists. */
export const HOSTED = import.meta.env.VITE_HOSTED === '1'

export const UNREACHABLE: RunnerStatus = { available: false, kotlinc: null, java: null, kotlinVersion: null, libs: [], hasCoroutines: false }

export async function fetchRunnerStatus(refresh = false): Promise<RunnerStatus & { reachable: boolean }> {
  if (HOSTED) return { ...UNREACHABLE, reachable: false }
  try {
    const r = await fetch(`/api/kotlin/status${refresh ? '?refresh=1' : ''}`)
    if (!r.ok) return { ...UNREACHABLE, reachable: false }
    return { ...(await r.json() as RunnerStatus), reachable: true }
  } catch {
    return { ...UNREACHABLE, reachable: false }
  }
}

export async function runKotlin(code: string, stdin = ''): Promise<RunResponse> {
  if (HOSTED)
    return { ok: false, phase: 'unavailable', stdout: '', stderr: 'This is the hosted (static) version, so Kotlin code cannot be executed here. Clone the repo and run "npm run dev" to execute code locally (see RUNNING.md).', exitCode: null, timedOut: false }
  try {
    const r = await fetch('/api/kotlin/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, stdin }),
    })
    return (await r.json()) as RunResponse
  } catch (e) {
    return { ok: false, phase: 'network', stdout: '', stderr: `Could not reach the local runner (${String(e)}). The dev server is probably not running: start it with "npm run dev" in the project folder and reload this page.`, exitCode: null, timedOut: false }
  }
}

export interface CompilerMessage { line: number; col: number; severity: 'error' | 'warning'; message: string }

/** Parse kotlinc diagnostics like `Main.kt:3:5: error: unresolved reference 'x'`. */
export function parseCompilerMessages(stderr: string): CompilerMessage[] {
  const out: CompilerMessage[] = []
  for (const line of stderr.split(/\r?\n/)) {
    const m = line.match(/Main\.kt:(\d+):(\d+):\s*(error|warning):\s*(.*)$/)
    if (m) out.push({ line: Number(m[1]), col: Number(m[2]), severity: m[3] as 'error' | 'warning', message: m[4] })
  }
  return out
}

export function usesCoroutines(code: string): boolean {
  return /import\s+kotlinx\.coroutines/.test(code)
}
