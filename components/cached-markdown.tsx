"use client"

import { useEffect } from "react"
import rehypeHighlight from "rehype-highlight"
import rehypeSlug from "rehype-slug"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { CodeBlock } from "@/components/code-block"
import { LinkedHeading } from "@/components/linked-heading"

const CACHE_KEY = "md:cache"

function readCache(slug: string): string | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const map = JSON.parse(raw) as Record<string, string>
    return map[slug] ?? null
  } catch {
    return null
  }
}

export function writeCache(slug: string, markdown: string) {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {}
    map[slug] = markdown
    localStorage.setItem(CACHE_KEY, JSON.stringify(map))
  } catch {}
}

export function CachedMarkdown({
  slug,
  markdown,
}: {
  slug: string
  markdown: string
}) {
  useEffect(() => {
    writeCache(slug, markdown)
  }, [slug, markdown])

  return (
    <article className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug, [rehypeHighlight, { detect: true }]]}
        components={{
          pre({ node, ...props }) {
            void node
            return <CodeBlock {...props} />
          },
          h1: ({ node, ...props }) => {
            void node
            return <LinkedHeading level={1} {...props} />
          },
          h2: ({ node, ...props }) => {
            void node
            return <LinkedHeading level={2} {...props} />
          },
          h3: ({ node, ...props }) => {
            void node
            return <LinkedHeading level={3} {...props} />
          },
          h4: ({ node, ...props }) => {
            void node
            return <LinkedHeading level={4} {...props} />
          },
          h5: ({ node, ...props }) => {
            void node
            return <LinkedHeading level={5} {...props} />
          },
          h6: ({ node, ...props }) => {
            void node
            return <LinkedHeading level={6} {...props} />
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </article>
  )
}
