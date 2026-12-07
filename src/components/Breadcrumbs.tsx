import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-muted">
      {items.map((it, i) => (
        <Fragment key={i}>
          {i > 0 && <ChevronRight size={12} />}
          {it.to ? <Link to={it.to} className="hover:text-fg">{it.label}</Link> : <span className="text-fg/80">{it.label}</span>}
        </Fragment>
      ))}
    </nav>
  )
}
