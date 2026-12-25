import postgres from "postgres"
import {
  legacyChecklistItems,
  reconcileChecklistItems,
  type ChecklistItems,
} from "./checklist"

const connectionString = process.env.DATABASE_URL

if (!connectionString) throw new Error("DATABASE_URL is not set")

export const sql = postgres(connectionString, { max: 1 })

export async function deleteExpiredPages() {
  await sql`
    delete from pages
    where user_id is null and created_at < now() - interval '24 hours'
  `
}

export async function deleteOwnedPage(slug: string, userId: string) {
  const rows = await sql<{ slug: string }[]>`
    delete from pages where slug = ${slug} and user_id = ${userId}
    returning slug
  `
  return rows.length === 1
}

export async function updateOwnedPage(
  slug: string,
  userId: string,
  markdown: string,
  title: string
) {
  return sql.begin(async (transaction) => {
    const [page] = await transaction<{
      markdown: string
      checklist_items: ChecklistItems | null
    }[]>`
      select markdown, checklist_items from pages
      where slug = ${slug} and user_id = ${userId}
      for update
    `
    if (!page) return false

    const items = reconcileChecklistItems(
      page.markdown,
      markdown,
      page.checklist_items ?? legacyChecklistItems(page.markdown)
    )
    await transaction`
      update pages
      set markdown = ${markdown}, title = ${title}, updated_at = now(),
          checklist_items = ${transaction.json(items)},
          checklist_revision = checklist_revision + ${Number(page.markdown !== markdown)}
      where slug = ${slug}
    `
    return true
  })
}

export async function saveChecklistState(
  slug: string,
  userId: string,
  revision: number,
  taskId: string,
  checked: boolean
) {
  return sql.begin(async (transaction) => {
    const [page] = await transaction<{
      markdown: string
      checklist_items: ChecklistItems | null
      checklist_revision: number
    }[]>`
      select markdown, checklist_items, checklist_revision from pages
      where slug = ${slug}
        and (user_id is not null or created_at >= now() - interval '24 hours')
      for update
    `
    if (!page) return 404
    if (page.checklist_revision !== revision) return 409
    const items = page.checklist_items ?? legacyChecklistItems(page.markdown)
    if (!Object.values(items).includes(taskId)) return 400

    await transaction`
      insert into checklist_states (user_id, page_slug, states)
      values (${userId}, ${slug}, jsonb_build_object(${taskId}::text, ${checked}::boolean))
      on conflict (user_id, page_slug) do update
      set states = checklist_states.states || excluded.states
    `
    return 204
  })
}

await sql`
  create table if not exists users (
    id uuid primary key,
    name varchar(80) not null,
    email varchar(254) unique not null,
    password_hash text not null,
    created_at timestamptz not null default now()
  )
`

await sql`
  create table if not exists pages (
    slug varchar(12) primary key,
    markdown text not null,
    title varchar(200),
    created_at timestamptz not null default now()
  )
`

await sql`alter table pages add column if not exists user_id uuid references users(id) on delete set null`
await sql`alter table pages add column if not exists title varchar(200)`
await sql`alter table pages add column if not exists updated_at timestamptz`
await sql`update pages set updated_at = created_at where updated_at is null`
await sql`alter table pages alter column updated_at set default now()`
await sql`alter table pages alter column updated_at set not null`
await sql`alter table pages add column if not exists checklist_items jsonb`
await sql`alter table pages add column if not exists checklist_revision integer not null default 0`
await sql`create index if not exists pages_user_id_idx on pages(user_id)`

await sql`
  create table if not exists checklist_states (
    user_id uuid not null references users(id) on delete cascade,
    page_slug varchar(12) not null references pages(slug) on delete cascade,
    states jsonb not null default '{}'::jsonb,
    primary key (user_id, page_slug)
  )
`
await sql`
  update checklist_states
  set states = (
    select jsonb_object_agg(key, case
      when jsonb_typeof(value) = 'string' then to_jsonb((value #>> '{}')::boolean)
      else value
    end)
    from jsonb_each(states)
  )
  where exists (
    select 1 from jsonb_each(states) where jsonb_typeof(value) = 'string'
  )
`

await sql`
  create table if not exists bookmarks (
    user_id uuid not null references users(id) on delete cascade,
    page_slug varchar(12) not null references pages(slug) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (user_id, page_slug)
  )
`

await sql`
  create table if not exists sessions (
    token_hash char(64) primary key,
    user_id uuid not null references users(id) on delete cascade,
    expires_at timestamptz not null
  )
`

await sql`
  create table if not exists auth_attempts (
    email varchar(254) primary key,
    attempts smallint not null default 0,
    window_start timestamptz not null default now()
  )
`
