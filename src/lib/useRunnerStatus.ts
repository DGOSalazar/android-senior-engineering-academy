import { useCallback, useEffect, useState } from 'react'
import { fetchRunnerStatus, type RunnerStatus } from './kotlin'

type Status = RunnerStatus & { reachable: boolean }
let cache: Status | null = null
let inflight: Promise<Status> | null = null

export function useRunnerStatus() {
  const [status, setStatus] = useState<Status | null>(cache)
  const [checking, setChecking] = useState(!cache)

  const refresh = useCallback(async (force = true) => {
    setChecking(true)
    inflight = fetchRunnerStatus(force)
    cache = await inflight
    inflight = null
    setStatus(cache)
    setChecking(false)
  }, [])

  useEffect(() => {
    if (cache) return
    ;(inflight ?? (inflight = fetchRunnerStatus(false))).then((s) => {
      cache = s
      inflight = null
      setStatus(s)
      setChecking(false)
    })
  }, [])

  return { status, checking, refresh }
}
