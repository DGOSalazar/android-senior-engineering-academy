import { lazy, Suspense, useEffect } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { NotFound } from './components/NotFound'
import { AppShell } from './components/layout/AppShell'
import { useStore } from './store/useStore'
import { Empty, Button } from './components/ui'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const LearningPath = lazy(() => import('./pages/LearningPath'))
const ModulePage = lazy(() => import('./pages/ModulePage'))
const LessonPage = lazy(() => import('./pages/LessonPage'))
const Playground = lazy(() => import('./pages/Playground'))
const Challenges = lazy(() => import('./pages/Challenges'))
const ChallengeDetail = lazy(() => import('./pages/ChallengeDetail'))
const Flashcards = lazy(() => import('./pages/Flashcards'))
const Interview = lazy(() => import('./pages/Interview'))
const Simulation = lazy(() => import('./pages/Simulation'))
const VisualCards = lazy(() => import('./pages/VisualCards'))
const VisualCardDetail = lazy(() => import('./pages/VisualCardDetail'))
const DesignLab = lazy(() => import('./pages/DesignLab'))
const DesignScenarioPage = lazy(() => import('./pages/DesignScenario'))
const DesignWorkspacePage = lazy(() => import('./pages/DesignWorkspace'))
const Analytics = lazy(() => import('./pages/Analytics'))
const LibraryPage = lazy(() => import('./pages/Library'))
const SettingsPage = lazy(() => import('./pages/Settings'))

function Loading() {
  return <div className="space-y-3"><div className="h-8 w-64 animate-pulse rounded bg-card" /><div className="h-40 animate-pulse rounded-xl bg-card" /><div className="h-40 animate-pulse rounded-xl bg-card" /></div>
}

function S({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<Loading />}>{children}</Suspense>
}

function ErrorPage() {
  return (
    <div className="p-10">
      <Empty title="Something went wrong" action={<Button variant="primary" onClick={() => location.assign('/')}>Reload app</Button>}>
        An unexpected error occurred while rendering this page. Your data is saved locally and is safe.
      </Empty>
    </div>
  )
}

const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <S><Dashboard /></S> },
      { path: '/path', element: <S><LearningPath /></S> },
      { path: '/module/:moduleId', element: <S><ModulePage /></S> },
      { path: '/lesson/:lessonId', element: <S><LessonPage /></S> },
      { path: '/playground', element: <S><Playground /></S> },
      { path: '/challenges', element: <S><Challenges /></S> },
      { path: '/challenges/:id', element: <S><ChallengeDetail /></S> },
      { path: '/flashcards', element: <S><Flashcards /></S> },
      { path: '/interview', element: <S><Interview /></S> },
      { path: '/interview/simulation', element: <S><Simulation /></S> },
      { path: '/visual', element: <S><VisualCards /></S> },
      { path: '/visual/:id', element: <S><VisualCardDetail /></S> },
      { path: '/design-lab', element: <S><DesignLab /></S> },
      { path: '/design-lab/workspace/:id', element: <S><DesignWorkspacePage /></S> },
      { path: '/design-lab/:id', element: <S><DesignScenarioPage /></S> },
      { path: '/analytics', element: <S><Analytics /></S> },
      { path: '/library', element: <S><LibraryPage /></S> },
      { path: '/settings', element: <S><SettingsPage /></S> },
      { path: '*', element: <NotFound /> },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' })

export function App() {
  const hydrated = useStore((s) => s.hydrated)
  const theme = useStore((s) => s.theme)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])
  if (!hydrated)
    return <div className="flex h-full items-center justify-center text-sm text-muted">Loading your local progress…</div>
  return <RouterProvider router={router} />
}
