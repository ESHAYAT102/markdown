import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import test from "node:test"

import {
  deleteExpiredPages,
  deleteOwnedPage,
  sql,
  updateOwnedPage,
} from "@/lib/db"

test("cleanup deletes only expired anonymous pages", async () => {
  const userId = randomUUID()
  const oldAnonymous = randomUUID().replaceAll("-", "").slice(0, 12)
  const freshAnonymous = randomUUID().replaceAll("-", "").slice(0, 12)
  const owned = randomUUID().replaceAll("-", "").slice(0, 12)

  try {
    await sql`
      insert into users (id, name, email, password_hash)
      values (${userId}, 'Cleanup test', ${`${userId}@example.com`}, 'test')
    `
    await sql`
      insert into pages (slug, markdown, user_id, created_at) values
        (${oldAnonymous}, 'old', null, now() - interval '25 hours'),
        (${freshAnonymous}, 'fresh', null, now()),
        (${owned}, 'owned', ${userId}, now() - interval '25 hours')
    `

    await deleteExpiredPages()
    const rows = await sql<{ slug: string }[]>`
      select slug from pages where slug in (${oldAnonymous}, ${freshAnonymous}, ${owned})
    `
    const slugs = new Set(rows.map((row) => row.slug))

    assert.equal(slugs.has(oldAnonymous), false)
    assert.equal(slugs.has(freshAnonymous), true)
    assert.equal(slugs.has(owned), true)
    assert.equal(
      await updateOwnedPage(owned, randomUUID(), "wrong", "Wrong"),
      false
    )
    assert.equal(
      await updateOwnedPage(owned, userId, "updated", "Updated"),
      true
    )
    const [updatedPage] = await sql<{ markdown: string; title: string }[]>`
      select markdown, title from pages where slug = ${owned}
    `
    assert.deepEqual(updatedPage, { markdown: "updated", title: "Updated" })
    await sql`insert into bookmarks (user_id, page_slug) values (${userId}, ${owned})`
    assert.equal(await deleteOwnedPage(owned, randomUUID()), false)
    assert.equal(await deleteOwnedPage(owned, userId), true)
    const bookmarks = await sql`
      select 1 from bookmarks where user_id = ${userId} and page_slug = ${owned}
    `
    assert.equal(bookmarks.length, 0)
  } finally {
    await sql`delete from pages where slug in (${oldAnonymous}, ${freshAnonymous}, ${owned})`
    await sql`delete from users where id = ${userId}`
    await sql.end()
  }
})
