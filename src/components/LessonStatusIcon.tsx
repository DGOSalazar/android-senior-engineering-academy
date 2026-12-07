import { CheckCircle2, Circle, CircleDot } from 'lucide-react'
import { useStore } from '@/store/useStore'

export function LessonStatusIcon({ lessonId, size = 15 }: { lessonId: string; size?: number }) {
  const status = useStore((s) => s.lessons[lessonId]?.status)
  if (status === 'completed') return <CheckCircle2 size={size} className="shrink-0 text-success" aria-label="Completed" />
  if (status === 'in-progress') return <CircleDot size={size} className="shrink-0 text-warning" aria-label="In progress" />
  return <Circle size={size} className="shrink-0 text-muted/60" aria-label="Not started" />
}
