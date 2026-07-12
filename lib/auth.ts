import {
  createHash,
  randomBytes,
} from "node:crypto"
import { cookies } from "next/headers"

import { sql } from "@/lib/db"

const cookieName = "markdown_session"
const sessionSeconds = 60 * 60 * 24 * 30

export type User = { id: string; name: string; email: string }

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(cookieName)?.value
  if (!token) return null

  const [user] = await sql<User[]>`
    select users.id, users.name, users.email
    from sessions
    join users on users.id = sessions.user_id
    where sessions.token_hash = ${tokenHash(token)}
      and sessions.expires_at > now()
  `
  return user ?? null
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("hex")
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${tokenHash(token)}, ${userId}, now() + interval '30 days')
  `
  const store = await cookies()
  store.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionSeconds,
    priority: "high",
  })
}

export async function endSession() {
  const store = await cookies()
  const token = store.get(cookieName)?.value
  if (token) await sql`delete from sessions where token_hash = ${tokenHash(token)}`
  store.delete(cookieName)
}
