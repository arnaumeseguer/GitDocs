import { useRef, useState, useEffect, type ComponentProps } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import CopyButton from './CopyButton'

function CodeBlock({ children }: ComponentProps<'pre'>) {
  const block = useRef<HTMLPreElement>(null)
  const [text, setText] = useState('')

  useEffect(() => setText(block.current?.textContent ?? ''), [children])

  return (
    <div className="code-block">
      <CopyButton text={text} className="code-copy" />
      <pre ref={block}>{children}</pre>
    </div>
  )
}

/** READMEs may contain HTML, so it is allowed but cleaned of anything unsafe. */
export default function Markdown({ children }: { children: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSanitize]}
        components={{ pre: ({ children }) => <CodeBlock>{children}</CodeBlock> }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
