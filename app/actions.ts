"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { endSession, getCurrentUser, startSession } from "@/lib/auth"
import { deleteOwnedPage, sql, updateOwnedPage } from "@/lib/db"
import { getMarkdownTitle } from "@/lib/markdown"
import { hashPassword, verifyPassword } from "@/lib/password"

export type PublishState = { error?: string }

export async function publishMarkdown(
  _state: PublishState,
  formData: FormData
): Promise<PublishState> {
  const markdown = formData.get("markdown")

  if (typeof markdown !== "string" || !markdown.trim()) {
    return { error: "Add some Markdown before publishing." }
  }
  if (Buffer.byteLength(markdown, "utf8") > 1_000_000) {
    return { error: "Markdown must be smaller than 1 MB." }
  }

  const slug = randomUUID().replaceAll("-", "").slice(0, 12)
  const user = await getCurrentUser()
  await sql`
    insert into pages (slug, markdown, title, user_id)
    values (${slug}, ${markdown}, ${getMarkdownTitle(markdown)}, ${user?.id ?? null})
  `
  redirect(`/${slug}`)
}

export async function editMarkdown(
  _state: PublishState,
  formData: FormData
): Promise<PublishState> {
  const slug = formData.get("slug")
  const markdown = formData.get("markdown")

  if (typeof slug !== "string" || !/^[a-f0-9]{12}$/.test(slug)) {
    return { error: "Invalid page." }
  }
  if (typeof markdown !== "string" || !markdown.trim()) {
    return { error: "Add some Markdown before saving." }
  }
  if (Buffer.byteLength(markdown, "utf8") > 1_000_000) {
    return { error: "Markdown must be smaller than 1 MB." }
  }

  const user = await getCurrentUser()
  if (
    !user ||
    !(await updateOwnedPage(
      slug,
      user.id,
      markdown,
      getMarkdownTitle(markdown)
    ))
  ) {
    return { error: "You can’t edit this page." }
  }

  revalidatePath("/")
  revalidatePath(`/${slug}`)
  redirect(`/${slug}`)
}

export type AuthState = { ok: boolean; error?: string }

export async function authenticate(formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim()
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
  const password = String(formData.get("password") ?? "")

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { ok: false, error: "Enter a valid email address." }
  }
  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: "Enter your name." }
  }
  if (
    password.length < 8 ||
    password.length > 128 ||
    !/[a-z]/i.test(password) ||
    !/\d/.test(password)
  ) {
    return {
      ok: false,
      error: "Use 8–128 characters with a letter and number.",
    }
  }

  const [attempts] = await sql<{ attempts: number }[]>`
    select attempts from auth_attempts
    where email = ${email} and window_start > now() - interval '15 minutes'
  `
  if ((attempts?.attempts ?? 0) >= 5) {
    return { ok: false, error: "Too many attempts. Try again in 15 minutes." }
  }

  const [existing] = await sql<
    { id: string; password_hash: string }[]
  >`select id, password_hash from users where email = ${email}`

  let userId = existing?.id
  if (existing) {
    if (!(await verifyPassword(password, existing.password_hash))) {
      await sql`
        insert into auth_attempts (email, attempts) values (${email}, 1)
        on conflict (email) do update set
          attempts = case
            when auth_attempts.window_start <= now() - interval '15 minutes' then 1
            else auth_attempts.attempts + 1
          end,
          window_start = case
            when auth_attempts.window_start <= now() - interval '15 minutes' then now()
            else auth_attempts.window_start
          end
      `
      return { ok: false, error: "Email or password is incorrect." }
    }
  } else {
    const id = randomUUID()
    const [created] = await sql<{ id: string }[]>`
      insert into users (id, name, email, password_hash)
      values (${id}, ${name}, ${email}, ${await hashPassword(password)})
      returning id
    `
    userId = created.id
  }

  await sql`delete from auth_attempts where email = ${email}`
  await startSession(userId)
  revalidatePath("/")
  return { ok: true }
}

export async function logOut() {
  await endSession()
  revalidatePath("/")
}

export async function deleteMarkdown(slug: string): Promise<AuthState> {
  if (!/^[a-f0-9]{12}$/.test(slug)) {
    return { ok: false, error: "Invalid page." }
  }

  const user = await getCurrentUser()
  if (!user || !(await deleteOwnedPage(slug, user.id))) {
    return { ok: false, error: "You can’t delete this page." }
  }

  revalidatePath("/")
  revalidatePath(`/${slug}`)
  return { ok: true }
}

export type BookmarkState = AuthState & { bookmarked?: boolean }

export async function toggleBookmark(slug: string): Promise<BookmarkState> {
  if (!/^[a-f0-9]{12}$/.test(slug)) {
    return { ok: false, error: "Invalid page." }
  }

  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Log in to bookmark pages." }

  const removed = await sql`
    delete from bookmarks where user_id = ${user.id} and page_slug = ${slug}
    returning page_slug
  `
  if (removed.length) {
    revalidatePath("/")
    return { ok: true, bookmarked: false }
  }

  const [added] = await sql`
    insert into bookmarks (user_id, page_slug)
    select ${user.id}, slug from pages
    where slug = ${slug}
      and (user_id is not null or created_at >= now() - interval '24 hours')
    on conflict do nothing
    returning page_slug
  `
  if (!added) return { ok: false, error: "This page is no longer available." }

  revalidatePath("/")
  return { ok: true, bookmarked: true }
}

export async function setChecklistItem(
  slug: string,
  offset: number,
  checked: boolean
): Promise<AuthState> {
  if (
    !/^[a-f0-9]{12}$/.test(slug) ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset >= 1_000_000
  ) {
    return { ok: false, error: "Invalid checklist item." }
  }

  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Log in to save checklist progress." }

  const [page] = await sql<{ slug: string }[]>`
    select slug from pages where slug = ${slug}
      and (user_id is not null or created_at >= now() - interval '24 hours')
  `
  if (!page) return { ok: false, error: "This page is no longer available." }

  await sql`
    insert into checklist_states (user_id, page_slug, states)
    values (${user.id}, ${slug}, jsonb_set('{}'::jsonb, array[${offset}::text], ${JSON.stringify(checked)}::jsonb, true))
    on conflict (user_id, page_slug) do update
    set states = jsonb_set(checklist_states.states, array[${offset}::text], ${JSON.stringify(checked)}::jsonb, true)
  `
  return { ok: true }
}
