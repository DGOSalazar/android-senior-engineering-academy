import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link } from 'react-router-dom'
import { CodeBlock } from './CodeBlock'
import { Mermaid } from './Mermaid'
import { cn } from '@/lib/utils'

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn('prose-asea', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => <>{children}</>,
          code: ({ className: cls, children: code, ...rest }) => {
            const m = /language-(\w+)/.exec(cls ?? '')
            const text = String(code ?? '')
            if (!m && !text.includes('\n')) return <code {...rest}>{code}</code>
            if (m?.[1] === 'mermaid') return <Mermaid chart={text} />
            return <CodeBlock code={text} language={m?.[1] ?? 'text'} className="my-3" playground={false} />
          },
          a: ({ href, children }) =>
            href?.startsWith('/') ? <Link to={href}>{children}</Link> : <a href={href} target="_blank" rel="noreferrer noopener">{children}</a>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
