"use client"

import { useEffect, useState } from "react"
import rehypeHighlight from "rehype-highlight"
import rehypeSlug from "rehype-slug"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { setChecklistItem } from "@/app/actions"
import { CodeBlock } from "@/components/code-block"
import { LinkedHeading } from "@/components/linked-heading"

const storageKey = (slug: string) => `md:checklist:${slug}`

export function InteractiveMarkdown({
  slug,
  markdown,
  loggedIn,
  initialStates,
}: {
  slug: string
  markdown: string
  loggedIn: boolean
  initialStates: Record<string, boolean>
}) {
  const [states, setStates] = useState(initialStates)

  useEffect(() => {
    if (loggedIn) return
    const timer = window.setTimeout(() => {
      try {
        setStates(JSON.parse(localStorage.getItem(storageKey(slug)) || "{}"))
      } catch {}
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loggedIn, slug])

  function toggle(offset: number, checked: boolean) {
    setStates((current) => ({ ...current, [offset]: checked }))
    if (loggedIn) {
      void setChecklistItem(slug, offset, checked)
        .then((result) => {
          if (!result.ok) throw new Error(result.error)
        })
        .catch(() =>
          setStates((current) => ({ ...current, [offset]: !checked }))
        )
    } else {
      try {
        const current = JSON.parse(
          localStorage.getItem(storageKey(slug)) || "{}"
        )
        localStorage.setItem(
          storageKey(slug),
          JSON.stringify({ ...current, [offset]: checked })
        )
      } catch {}
    }
  }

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
          input({ node, ...props }) {
            if (props.type !== "checkbox") return <input {...props} />
            const offset = node?.position?.start.offset ?? 0
            return (
              <input
                {...props}
                checked={states[offset] ?? Boolean(props.checked)}
                disabled={false}
                onChange={(event) =>
                  toggle(offset, event.currentTarget.checked)
                }
              />
            )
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
