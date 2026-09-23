"use client"

import { createContext, useContext, useEffect, useState } from "react"
import rehypeHighlight from "rehype-highlight"
import rehypeSlug from "rehype-slug"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { CodeBlock } from "@/components/code-block"
import { LinkedHeading } from "@/components/linked-heading"
import { Checkbox } from "@/components/ui/checkbox"

const ChecklistItem = createContext<{ offset: number; label: string } | null>(
  null
)
const storageKey = (slug: string) => `md:checklist:v2:${slug}`
const pendingKey = (slug: string, userId: string) =>
  `md:checklist:pending:${userId}:${slug}`

function readStates(key: string): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}")
  } catch {
    return {}
  }
}

async function saveChecklistItem(
  slug: string,
  offset: number,
  checked: boolean
) {
  try {
    await fetch("/api/checklist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, offset, checked }),
      keepalive: true,
    })
  } catch {}
}

export function InteractiveMarkdown({
  slug,
  markdown,
  userId,
  initialStates,
}: {
  slug: string
  markdown: string
  userId: string | null
  initialStates: Record<string, boolean>
}) {
  const [states, setStates] = useState(initialStates)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!userId) {
        setStates((current) => ({
          ...current,
          ...readStates(storageKey(slug)),
        }))
        return
      }
      const storage = pendingKey(slug, userId)
      const pending = readStates(storage)
      for (const [key, checked] of Object.entries(pending)) {
        if (initialStates[key] === checked) {
          delete pending[key]
          continue
        }
        if (/^p\d+$/.test(key) && typeof checked === "boolean") {
          void saveChecklistItem(slug, Number(key.slice(1)), checked)
        }
      }
      try {
        localStorage.setItem(storage, JSON.stringify(pending))
      } catch {}
      setStates((current) => ({ ...initialStates, ...current, ...pending }))
    }, 0)
    return () => window.clearTimeout(timer)
  }, [initialStates, slug, userId])

  function toggle(offset: number, checked: boolean) {
    const key = `p${offset}`
    setStates((current) => ({ ...current, [key]: checked }))
    if (userId) {
      const storage = pendingKey(slug, userId)
      try {
        localStorage.setItem(
          storage,
          JSON.stringify({ ...readStates(storage), [key]: checked })
        )
      } catch {}
      void saveChecklistItem(slug, offset, checked)
    } else {
      try {
        const storage = storageKey(slug)
        localStorage.setItem(
          storage,
          JSON.stringify({ ...readStates(storage), [key]: checked })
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
          li({ node, children, ...props }) {
            const offset = node?.position?.start.offset
            const label = node?.children
              .filter((child) => child.type === "text")
              .map((child) => child.value)
              .join("")
              .trim()
            return (
              <ChecklistItem.Provider
                value={
                  offset === undefined ? null : { offset, label: label ?? "" }
                }
              >
                <li
                  {...props}
                  onClick={(event) => {
                    if (
                      offset === undefined ||
                      !(event.target instanceof Element)
                    )
                      return
                    if (event.target.closest("li") !== event.currentTarget)
                      return
                    if (
                      event.target.closest("button, a, input, select, textarea")
                    )
                      return
                    const checkbox =
                      event.currentTarget.querySelector<HTMLElement>(
                        ':scope > [role="checkbox"], :scope > p > [role="checkbox"]'
                      )
                    if (checkbox) {
                      toggle(
                        offset,
                        checkbox.getAttribute("aria-checked") !== "true"
                      )
                    }
                  }}
                >
                  {children}
                </li>
              </ChecklistItem.Provider>
            )
          },
          input({ node, ...props }) {
            void node
            if (props.type !== "checkbox") return <input {...props} />
            return (
              <ChecklistInput
                markdownChecked={Boolean(props.checked)}
                states={states}
                toggle={toggle}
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

function ChecklistInput({
  markdownChecked,
  states,
  toggle,
}: {
  markdownChecked: boolean
  states: Record<string, boolean>
  toggle: (offset: number, checked: boolean) => void
}) {
  const item = useContext(ChecklistItem)
  const key = `p${item?.offset ?? 0}`
  return (
    <Checkbox
      aria-label={item?.label || "Checklist item"}
      className="mr-1 inline-flex align-middle"
      checked={states[key] ?? markdownChecked}
      onCheckedChange={(checked) => toggle(item?.offset ?? 0, checked === true)}
    />
  )
}
