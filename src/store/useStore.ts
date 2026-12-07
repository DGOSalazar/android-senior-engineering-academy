import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { idbStorage } from './idbStorage'
import { review, type CardState, type Grade } from '@/lib/srs'
import { dayKey, uid } from '@/lib/utils'
import type { Flashcard, ModuleId } from '@/content/types'

export type ActivityKind =
  | 'lesson-started' | 'lesson-completed' | 'quiz' | 'flashcard' | 'interview'
  | 'simulation' | 'challenge-attempt' | 'challenge-solved' | 'visual-understood' | 'design-saved'

export interface Activity { id: string; at: string; kind: ActivityKind; label: string; href?: string; moduleId?: ModuleId }

export interface LessonProgress {
  status: 'in-progress' | 'completed'
  startedAt: string
  completedAt?: string
  quizBest?: number // 0..1
  quizAttempts: number
}

export type AnswerResult = 'correct' | 'partial' | 'incorrect'
export interface QuestionAttempt { at: string; result: AnswerResult; mode: 'practice' | 'simulation'; answer?: string }

export interface ChallengeState {
  attempts: number
  solved: boolean
  /** true when every test passed in the local Kotlin runner; false when self-reported. */
  verified: boolean
  solvedAt?: string
  code?: string
  hintsRevealed: number
  solutionRevealed: boolean
  lastResult?: { passed: number; total: number; at: string }
}

export interface SimulationResult {
  id: string
  at: string
  total: number
  correct: number
  partial: number
  durationSec: number
  questionIds: string[]
  results: Record<string, AnswerResult>
}

export interface Snippet { id: string; title: string; code: string; updatedAt: string }

export interface DesignWorkspace {
  id: string
  title: string
  scenarioId?: string
  mermaid: string
  notes: Record<string, string>
  updatedAt: string
}

export interface AppData {
  version: 1
  lessons: Record<string, LessonProgress>
  cards: Record<string, CardState>
  customFlashcards: Flashcard[]
  questions: Record<string, QuestionAttempt[]>
  challenges: Record<string, ChallengeState>
  simulations: SimulationResult[]
  studySeconds: Record<string, number> // day -> seconds
  activity: Activity[]
  notes: Record<string, string> // lessonId -> markdown notes
  bookmarks: string[] // "lesson:id" | "question:id" | "challenge:id"
  favorites: string[] // "visual:id" | "flashcard:id"
  understood: string[] // visual card ids
  recent: { key: string; title: string; href: string; at: string }[]
  snippets: Snippet[]
  designs: Record<string, DesignWorkspace>
  theme: 'dark' | 'light'
  trackingPaused: boolean
}

export const initialData: AppData = {
  version: 1,
  lessons: {}, cards: {}, customFlashcards: [], questions: {}, challenges: {}, simulations: [],
  studySeconds: {}, activity: [], notes: {}, bookmarks: [], favorites: [], understood: [],
  recent: [], snippets: [], designs: {}, theme: 'dark', trackingPaused: false,
}

interface Actions {
  log: (a: Omit<Activity, 'id' | 'at'>) => void
  startLesson: (lessonId: string, title: string, moduleId: ModuleId) => void
  completeLesson: (lessonId: string, title: string, moduleId: ModuleId) => void
  reopenLesson: (lessonId: string) => void
  recordQuiz: (lessonId: string, score: number, title: string, moduleId: ModuleId) => void
  gradeCard: (cardId: string, grade: Grade, moduleId: ModuleId) => void
  addCustomCard: (card: Omit<Flashcard, 'id'>) => void
  updateCustomCard: (card: Flashcard) => void
  deleteCustomCard: (id: string) => void
  answerQuestion: (questionId: string, result: AnswerResult, mode: 'practice' | 'simulation', moduleId: ModuleId, answer?: string) => void
  saveSimulation: (r: Omit<SimulationResult, 'id' | 'at'>) => void
  updateChallenge: (id: string, patch: Partial<ChallengeState>) => void
  recordChallengeRun: (id: string, title: string, moduleId: ModuleId, passed: number, total: number) => void
  markChallengeSolvedManually: (id: string, title: string, moduleId: ModuleId) => void
  addStudySeconds: (seconds: number) => void
  setNote: (lessonId: string, text: string) => void
  toggleBookmark: (key: string) => void
  toggleFavorite: (key: string) => void
  toggleUnderstood: (visualId: string, title: string, moduleId: ModuleId) => void
  visit: (key: string, title: string, href: string) => void
  saveSnippet: (s: { id?: string; title: string; code: string }) => string
  deleteSnippet: (id: string) => void
  saveDesign: (w: Omit<DesignWorkspace, 'updatedAt'>) => void
  deleteDesign: (id: string) => void
  setTheme: (t: 'dark' | 'light') => void
  setTrackingPaused: (p: boolean) => void
  importData: (data: AppData) => void
  resetAll: () => void
}

export type Store = AppData & Actions & { hydrated: boolean }

const now = () => new Date().toISOString()

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initialData,
      hydrated: false,

      log: (a) =>
        set((s) => ({ activity: [{ ...a, id: uid('act'), at: now() }, ...s.activity].slice(0, 300) })),

      startLesson: (lessonId, title, moduleId) => {
        if (get().lessons[lessonId]) return
        set((s) => ({ lessons: { ...s.lessons, [lessonId]: { status: 'in-progress', startedAt: now(), quizAttempts: 0 } } }))
        get().log({ kind: 'lesson-started', label: title, href: `/lesson/${lessonId}`, moduleId })
      },
      completeLesson: (lessonId, title, moduleId) => {
        set((s) => {
          const prev = s.lessons[lessonId] ?? { status: 'in-progress' as const, startedAt: now(), quizAttempts: 0 }
          return { lessons: { ...s.lessons, [lessonId]: { ...prev, status: 'completed', completedAt: now() } } }
        })
        get().log({ kind: 'lesson-completed', label: title, href: `/lesson/${lessonId}`, moduleId })
      },
      reopenLesson: (lessonId) =>
        set((s) => {
          const prev = s.lessons[lessonId]
          if (!prev) return {}
          return { lessons: { ...s.lessons, [lessonId]: { ...prev, status: 'in-progress', completedAt: undefined } } }
        }),
      recordQuiz: (lessonId, score, title, moduleId) => {
        set((s) => {
          const prev = s.lessons[lessonId] ?? { status: 'in-progress' as const, startedAt: now(), quizAttempts: 0 }
          return {
            lessons: {
              ...s.lessons,
              [lessonId]: { ...prev, quizAttempts: prev.quizAttempts + 1, quizBest: Math.max(prev.quizBest ?? 0, score) },
            },
          }
        })
        get().log({ kind: 'quiz', label: `${title} — ${Math.round(score * 100)}%`, href: `/lesson/${lessonId}`, moduleId })
      },

      gradeCard: (cardId, grade, moduleId) => {
        set((s) => ({ cards: { ...s.cards, [cardId]: review(s.cards[cardId], grade, dayKey()) } }))
        get().log({ kind: 'flashcard', label: `Reviewed card (${grade})`, href: '/flashcards', moduleId })
      },
      addCustomCard: (card) => set((s) => ({ customFlashcards: [...s.customFlashcards, { ...card, id: uid('custom') }] })),
      updateCustomCard: (card) =>
        set((s) => ({ customFlashcards: s.customFlashcards.map((c) => (c.id === card.id ? card : c)) })),
      deleteCustomCard: (id) =>
        set((s) => {
          const cards = { ...s.cards }
          delete cards[id]
          return { customFlashcards: s.customFlashcards.filter((c) => c.id !== id), cards }
        }),

      answerQuestion: (questionId, result, mode, moduleId, answer) => {
        set((s) => ({
          questions: { ...s.questions, [questionId]: [...(s.questions[questionId] ?? []), { at: now(), result, mode, answer }].slice(-20) },
        }))
        if (mode === 'practice') get().log({ kind: 'interview', label: `Answered question (${result})`, href: `/interview?q=${questionId}`, moduleId })
      },
      saveSimulation: (r) => {
        set((s) => ({ simulations: [{ ...r, id: uid('sim'), at: now() }, ...s.simulations].slice(0, 50) }))
        get().log({ kind: 'simulation', label: `Interview simulation — ${r.correct}/${r.total} correct`, href: '/interview/simulation' })
      },

      updateChallenge: (id, patch) =>
        set((s) => {
          const prev: ChallengeState = s.challenges[id] ?? { attempts: 0, solved: false, verified: false, hintsRevealed: 0, solutionRevealed: false }
          return { challenges: { ...s.challenges, [id]: { ...prev, ...patch } } }
        }),
      recordChallengeRun: (id, title, moduleId, passed, total) => {
        const prev = get().challenges[id]
        const allPassed = total > 0 && passed === total
        const firstSolve = allPassed && !prev?.verified
        get().updateChallenge(id, {
          attempts: (prev?.attempts ?? 0) + 1,
          lastResult: { passed, total, at: now() },
          ...(allPassed ? { solved: true, verified: true, solvedAt: prev?.solvedAt ?? now() } : {}),
        })
        get().log({
          kind: firstSolve ? 'challenge-solved' : 'challenge-attempt',
          label: `${title} — ${passed}/${total} tests`, href: `/challenges/${id}`, moduleId,
        })
      },
      markChallengeSolvedManually: (id, title, moduleId) => {
        const prev = get().challenges[id]
        get().updateChallenge(id, { solved: true, verified: prev?.verified ?? false, solvedAt: prev?.solvedAt ?? now(), attempts: Math.max(1, prev?.attempts ?? 0) })
        get().log({ kind: 'challenge-solved', label: `${title} (self-reported)`, href: `/challenges/${id}`, moduleId })
      },

      addStudySeconds: (seconds) =>
        set((s) => {
          const k = dayKey()
          return { studySeconds: { ...s.studySeconds, [k]: (s.studySeconds[k] ?? 0) + seconds } }
        }),
      setNote: (lessonId, text) => set((s) => ({ notes: { ...s.notes, [lessonId]: text } })),
      toggleBookmark: (key) =>
        set((s) => ({ bookmarks: s.bookmarks.includes(key) ? s.bookmarks.filter((b) => b !== key) : [key, ...s.bookmarks] })),
      toggleFavorite: (key) =>
        set((s) => ({ favorites: s.favorites.includes(key) ? s.favorites.filter((b) => b !== key) : [key, ...s.favorites] })),
      toggleUnderstood: (visualId, title, moduleId) => {
        const has = get().understood.includes(visualId)
        set((s) => ({ understood: has ? s.understood.filter((v) => v !== visualId) : [...s.understood, visualId] }))
        if (!has) get().log({ kind: 'visual-understood', label: title, href: `/visual/${visualId}`, moduleId })
      },
      visit: (key, title, href) =>
        set((s) => ({ recent: [{ key, title, href, at: now() }, ...s.recent.filter((r) => r.key !== key)].slice(0, 20) })),
      saveSnippet: ({ id, title, code }) => {
        const sid = id ?? uid('snip')
        set((s) => {
          const exists = s.snippets.some((x) => x.id === sid)
          const snip = { id: sid, title, code, updatedAt: now() }
          return { snippets: exists ? s.snippets.map((x) => (x.id === sid ? snip : x)) : [snip, ...s.snippets] }
        })
        return sid
      },
      deleteSnippet: (id) => set((s) => ({ snippets: s.snippets.filter((x) => x.id !== id) })),
      saveDesign: (w) => {
        set((s) => ({ designs: { ...s.designs, [w.id]: { ...w, updatedAt: now() } } }))
        // Auto-save runs often; record at most one activity entry per workspace every 30 minutes.
        const href = `/design-lab/workspace/${w.id}`
        const recent = get().activity.find((a) => a.href === href && a.kind === 'design-saved')
        if (!recent || Date.now() - new Date(recent.at).getTime() > 30 * 60_000)
          get().log({ kind: 'design-saved', label: `Worked on design: ${w.title}`, href })
      },
      deleteDesign: (id) =>
        set((s) => {
          const designs = { ...s.designs }
          delete designs[id]
          return { designs }
        }),
      setTheme: (theme) => {
        try { localStorage.setItem('asea-theme', theme) } catch { /* ignore */ }
        set({ theme })
      },
      setTrackingPaused: (trackingPaused) => set({ trackingPaused }),
      importData: (data) => set({ ...initialData, ...data, version: 1 }),
      resetAll: () => set({ ...initialData, theme: get().theme }),
    }),
    {
      name: 'asea-store',
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => {
        const data: Partial<Store> = { ...s }
        delete data.hydrated
        for (const k of Object.keys(data) as (keyof Store)[]) if (typeof data[k] === 'function') delete data[k]
        return data as AppData
      },
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true })
      },
    },
  ),
)

/** Extract only the serializable learning data (for export). */
export function snapshot(): AppData {
  const s = useStore.getState()
  const out = {} as Record<string, unknown>
  for (const k of Object.keys(initialData)) out[k] = s[k as keyof AppData]
  return out as unknown as AppData
}

export function isAppData(x: unknown): x is AppData {
  if (!x || typeof x !== 'object') return false
  const o = x as Record<string, unknown>
  return o.version === 1 && typeof o.lessons === 'object' && typeof o.cards === 'object' && Array.isArray(o.activity)
}
