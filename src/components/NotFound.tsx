import { Link } from 'react-router-dom'
import { Button, Empty } from './ui'

export function NotFound({ what = 'Page' }: { what?: string }) {
  return (
    <Empty title={`${what} not found`} action={<Link to="/"><Button variant="primary">Back to dashboard</Button></Link>}>
      The link may be outdated or the item was removed.
    </Empty>
  )
}
