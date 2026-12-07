import type { MasteryLevel } from '@/lib/analytics'
import { Badge } from './ui'

const TONE: Record<MasteryLevel, 'muted' | 'warning' | 'primary' | 'success' | 'default'> = {
  'Not Started': 'muted', Learning: 'warning', Practicing: 'default', Proficient: 'primary', 'Interview Ready': 'success',
}
export function MasteryBadge({ level }: { level: MasteryLevel }) {
  return <Badge tone={TONE[level]}>{level}</Badge>
}
