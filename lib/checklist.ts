import { randomUUID } from "node:crypto"
import remarkGfm from "remark-gfm"
import remarkParse from "remark-parse"
import { unified } from "unified"

export type ChecklistItems = Record<number, string>

type MarkdownNode = {
  type: string
  checked?: boolean | null
  depth?: number
  position?: { start: { offset?: number }; end: { offset?: number } }
  children?: MarkdownNode[]
}

function readTasks(markdown: string) {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown)
  const tasks: { offset: number; label: string; path: string }[] = []
  const headings: string[] = []

  function visit(node: MarkdownNode, parents: string[]) {
    if (node.type === "heading" && node.depth) {
      headings.length = node.depth - 1
      headings[node.depth - 1] = markdown
        .slice(node.position?.start.offset, node.position?.end.offset)
        .trim()
    }
    const offset = node.position?.start.offset
    if (node.type === "listItem" && typeof node.checked === "boolean" && offset !== undefined) {
      const label = node.children
        ?.filter((child) => child.type !== "list")
        .map((child) => markdown
          .slice(child.position?.start.offset, child.position?.end.offset)
          .replace(/^\[[ xX]\][ \t]*/, "")
          // Saving through the form changes line endings and nesting changes indentation.
          .replace(/\s+/g, " ")
          .trim())
        .join("\n") ?? ""
      parents = [...parents, label]
      tasks.push({ offset, label, path: JSON.stringify([headings, parents]) })
    }
    node.children?.forEach((child) => visit(child, parents))
  }

  visit(tree, [])
  return tasks
}

export function legacyChecklistItems(markdown: string): ChecklistItems {
  return Object.fromEntries(readTasks(markdown).map(({ offset }) => [offset, `p${offset}`]))
}

export function currentChecklistItems(
  markdown: string,
  stored: ChecklistItems | null
): ChecklistItems {
  const legacy = legacyChecklistItems(markdown)
  // A previous app version can edit the Markdown without updating the stored items.
  return stored && Object.keys(stored).join() === Object.keys(legacy).join()
    ? stored
    : legacy
}

export function reconcileChecklistItems(
  before: string,
  after: string,
  previous: ChecklistItems
): ChecklistItems {
  if (before === after) return previous

  const oldTasks = readTasks(before)
  const newTasks = readTasks(after)
  if (
    oldTasks.length === newTasks.length &&
    oldTasks.every(({ path }, index) => path === newTasks[index].path)
  ) {
    return Object.fromEntries(newTasks.map(({ offset }, index) => [
      offset,
      previous[oldTasks[index].offset] || randomUUID(),
    ]))
  }

  function uniqueOffsets(tasks: typeof oldTasks, key: "label" | "path") {
    const offsets = new Map<string, number | null>()
    for (const task of tasks) {
      offsets.set(task[key], offsets.has(task[key]) ? null : task.offset)
    }
    return offsets
  }

  const oldByLabel = uniqueOffsets(oldTasks, "label")
  const newByLabel = uniqueOffsets(newTasks, "label")
  const oldByPath = uniqueOffsets(oldTasks, "path")
  const newByPath = uniqueOffsets(newTasks, "path")
  return Object.fromEntries(newTasks.map(({ offset, label, path }) => {
    // Repeated labels keep their identity only if their headings and parents tell them apart.
    const oldOffset = oldByLabel.get(label) != null && newByLabel.get(label) === offset
      ? oldByLabel.get(label)
      : newByPath.get(path) === offset
        ? oldByPath.get(path)
        : undefined
    const retained = label && oldOffset != null ? previous[oldOffset] : undefined
    return [offset, retained || randomUUID()]
  }))
}
