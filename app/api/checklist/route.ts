import { getCurrentUser } from "@/lib/auth"
import { sql } from "@/lib/db"

export async function POST(request: Request) {
  let value: unknown
  try {
    value = await request.json()
  } catch {
    return new Response(null, { status: 400 })
  }

  const { slug, offset, checked } = (value ?? {}) as Record<string, unknown>
  if (
    typeof slug !== "string" ||
    !/^[a-f0-9]{12}$/.test(slug) ||
    typeof offset !== "number" ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset >= 1_000_000 ||
    typeof checked !== "boolean"
  ) {
    return new Response(null, { status: 400 })
  }

  const user = await getCurrentUser()
  if (!user) return new Response(null, { status: 401 })

  const key = `p${offset}`
  const [saved] = await sql`
    insert into checklist_states (user_id, page_slug, states)
    select ${user.id}, slug, jsonb_set('{}'::jsonb, array[${key}], to_jsonb(${checked}::boolean), true)
    from pages
    where slug = ${slug}
      and (user_id is not null or created_at >= now() - interval '24 hours')
    on conflict (user_id, page_slug) do update
    set states = jsonb_set(checklist_states.states, array[${key}], to_jsonb(${checked}::boolean), true)
    returning page_slug
  `
  return new Response(null, { status: saved ? 204 : 404 })
}
