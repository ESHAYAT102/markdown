import { getCurrentUser } from "@/lib/auth"
import { saveChecklistState } from "@/lib/db"

export async function POST(request: Request) {
  let value: unknown
  try {
    value = await request.json()
  } catch {
    return new Response(null, { status: 400 })
  }

  const { slug, revision, taskId, checked } = (value ?? {}) as Record<string, unknown>
  if (
    typeof slug !== "string" ||
    !/^[a-f0-9]{12}$/.test(slug) ||
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    typeof taskId !== "string" ||
    !/^(?:p\d{1,6}|[0-9a-f-]{36})$/.test(taskId) ||
    typeof checked !== "boolean"
  ) {
    return new Response(null, { status: 400 })
  }

  const user = await getCurrentUser()
  if (!user) return new Response(null, { status: 401 })

  const status = await saveChecklistState(slug, user.id, revision, taskId, checked)
  return new Response(null, { status })
}
