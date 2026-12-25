"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import rehypeHighlight from "rehype-highlight"
import rehypeSlug from "rehype-slug"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { toast } from "sonner"

import { CodeBlock } from "@/components/code-block"
import { LinkedHeading } from "@/components/linked-heading"
import { Checkbox } from "@/components/ui/checkbox"
import type { ChecklistItems } from "@/lib/checklist"

const ChecklistItem = createContext<{ id: string; label: string } | null>(
  null
)
const storageKey = (slug: string) => `md:checklist:v3:${slug}`
const legacyStorageKey = (slug: string) => `md:checklist:v2:${slug}`
const pendingKey = (slug: string, userId: string) =>
  `md:checklist:pending:v2:${userId}:${slug}`

type PendingCheck = { checked: boolean; token: string }
type StoredChecks<T> = { revision: number; states: Record<string, T> }

// Going back can restore a page payload older than the checks saved since then.
const savedChecks = new Map<string, Record<string, boolean>>()

function readStorage<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") as T | null
  } catch {
    return null
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

export function InteractiveMarkdown({
  slug,
  markdown,
  revision,
  items,
  userId,
  initialStates,
}: {
  slug: string
  markdown: string
  revision: number
  items: ChecklistItems
  userId: string | null
  initialStates: Record<string, boolean>
}) {
  const router = useRouter()
  const requests = useRef(new Map<string, Promise<void>>())
  const guestKey = storageKey(slug)
  const signedInKey = userId ? pendingKey(slug, userId) : null
  const [states, setStates] = useState(() => ({
    ...initialStates,
    ...(signedInKey ? savedChecks.get(`${signedInKey}:${revision}`) : null),
  }))

  const submit = useCallback((taskId: string, pending: PendingCheck) => {
    if (!signedInKey) return
    const queue = requests.current
    const request = (queue.get(taskId) ?? Promise.resolve()).then(async () => {
      try {
        const response = await fetch("/api/checklist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, revision, taskId, checked: pending.checked }),
          keepalive: true,
        })
        if (response.ok) {
          const savedKey = `${signedInKey}:${revision}`
          savedChecks.set(savedKey, {
            ...savedChecks.get(savedKey),
            [taskId]: pending.checked,
          })
        }
        if (response.ok || response.status === 409) {
          const saved = readStorage<StoredChecks<PendingCheck>>(signedInKey)
          if (saved?.revision === revision && saved.states[taskId]?.token === pending.token) {
            delete saved.states[taskId]
            writeStorage(signedInKey, saved)
          }
          if (response.status === 409) {
            toast.error("This checklist changed. Refreshing to show the latest tasks.")
            router.refresh()
          }
        } else {
          toast.error("Could not sync this checklist change.")
        }
      } catch {
        toast.error("Could not sync this checklist change.")
      }
    })
    queue.set(taskId, request)
    void request.then(() => {
      if (queue.get(taskId) === request) queue.delete(taskId)
    })
  }, [revision, router, signedInKey, slug])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!signedInKey) {
        const saved = readStorage<StoredChecks<boolean>>(guestKey)
        const local = saved?.states ?? readStorage<Record<string, boolean>>(legacyStorageKey(slug)) ?? {}
        if (!saved || saved.revision < revision) {
          writeStorage(guestKey, { revision, states: local })
        }
        setStates((current) => ({ ...local, ...current }))
        return
      }
      const saved = readStorage<StoredChecks<PendingCheck>>(signedInKey)
      if (!saved || saved.revision !== revision) return
      const pendingStates: Record<string, boolean> = {}
      for (const [taskId, pending] of Object.entries(saved.states)) {
        pendingStates[taskId] = pending.checked
        if (!requests.current.has(taskId)) {
          submit(taskId, pending)
        }
      }
      setStates((current) => ({ ...current, ...pendingStates }))
    }, 0)
    return () => window.clearTimeout(timer)
  }, [guestKey, revision, signedInKey, slug, submit])

  function toggle(taskId: string, checked: boolean) {
    if (signedInKey) {
      const saved = readStorage<StoredChecks<PendingCheck>>(signedInKey)
      const pending = {
        checked,
        token: Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),
      }
      if (!saved || saved.revision <= revision) {
        const previous = saved?.revision === revision ? saved.states : {}
        writeStorage(signedInKey, { revision, states: { ...previous, [taskId]: pending } })
      }
      submit(taskId, pending)
    } else {
      const saved = readStorage<StoredChecks<boolean>>(guestKey)
      if (saved && saved.revision > revision) {
        toast.error("This checklist changed. Refreshing to show the latest tasks.")
        router.refresh()
        return
      }
      const previous = saved?.states ?? readStorage<Record<string, boolean>>(legacyStorageKey(slug)) ?? {}
      writeStorage(guestKey, { revision, states: { ...previous, [taskId]: checked } })
    }
    setStates((current) => ({ ...current, [taskId]: checked }))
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
            const taskId = offset === undefined ? undefined : items[offset]
            const label = node?.children
              .filter((child) => child.type === "text")
              .map((child) => child.value)
              .join("")
              .trim()
            return (
              <ChecklistItem.Provider
                value={
                  taskId === undefined ? null : { id: taskId, label: label ?? "" }
                }
              >
                <li
                  {...props}
                  onClick={(event) => {
                    if (
                      taskId === undefined ||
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
                        taskId,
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
  toggle: (taskId: string, checked: boolean) => void
}) {
  const item = useContext(ChecklistItem)
  return (
    <Checkbox
      aria-label={item?.label || "Checklist item"}
      className="mr-1 inline-flex align-middle"
      checked={(item && states[item.id]) ?? markdownChecked}
      disabled={!item}
      onCheckedChange={(checked) => item && toggle(item.id, checked === true)}
    />
  )
}
