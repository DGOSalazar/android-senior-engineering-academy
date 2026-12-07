import { useEffect } from 'react'
import { useStore } from '@/store/useStore'

const IDLE_MS = 2 * 60 * 1000
const TICK_MS = 15 * 1000

/**
 * Counts active study time: only while the tab is visible and the learner interacted
 * in the last two minutes. Can be paused from the top bar.
 */
export function useStudyTracker() {
  const paused = useStore((s) => s.trackingPaused)
  const hydrated = useStore((s) => s.hydrated)
  useEffect(() => {
    if (paused || !hydrated) return
    let last = Date.now()
    const mark = () => { last = Date.now() }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'pointermove'] as const
    events.forEach((e) => window.addEventListener(e, mark, { passive: true }))
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - last < IDLE_MS) {
        useStore.getState().addStudySeconds(TICK_MS / 1000)
      }
    }, TICK_MS)
    return () => {
      window.clearInterval(id)
      events.forEach((e) => window.removeEventListener(e, mark))
    }
  }, [paused, hydrated])
}
