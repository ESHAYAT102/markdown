import { randomUUID } from "node:crypto"
import remarkGfm from "remark-gfm"
import remarkParse from "remark-parse"
import { unified } from "unified"

export type ChecklistItems = Record<number, string>

type MarkdownNode = {
  type: string
  checked?: boolean | null
  position?: { start: { offset?: number }; end: { offset?: number } }
  children?: MarkdownNode[]
}

function readTasks(markdown: string) {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown)
  const tasks: { offset: number; label: string }[] = []

  function visit(node: MarkdownNode) {
    const offset = node.position?.start.offset
    if (node.type === "listItem" && typeof node.checked === "boolean" && offset !== undefined) {
      const label = node.children
        ?.filter((child) => child.type !== "list")
        .map((child) => markdown
          .slice(child.position?.start.offset, child.position?.end.offset)
          .replace(/^\[[ xX]\][ \t]*/, "")
          .trim())
        .join("\n") ?? ""
      tasks.push({ offset, label })
    }
    node.children?.forEach(visit)
  }

  visit(tree)
  return tasks
}

export function legacyChecklistItems(markdown: string): ChecklistItems {
  return Object.fromEntries(readTasks(markdown).map(({ offset }) => [offset, `p${offset}`]))
}

export function reconcileChecklistItems(
  before: string,
  after: string,
  previous: ChecklistItems
): ChecklistItems {
  if (before === after) return previous

  function uniqueOffsets(tasks: ReturnType<typeof readTasks>) {
    const byLabel = new Map<string, number | null>()
    for (const { label, offset } of tasks) {
      byLabel.set(label, byLabel.has(label) ? null : offset)
    }
    return byLabel
  }

  const newTasks = readTasks(after)
  const oldByLabel = uniqueOffsets(readTasks(before))
  const newByLabel = uniqueOffsets(newTasks)
  return Object.fromEntries(newTasks.map(({ offset, label }) => {
    const oldOffset = oldByLabel.get(label)
    // Duplicate labels do not establish which occurrence kept its identity.
    const retained = label && oldOffset != null && newByLabel.get(label) === offset
      ? previous[oldOffset]
      : undefined
    return [offset, retained || randomUUID()]
  }))
}
