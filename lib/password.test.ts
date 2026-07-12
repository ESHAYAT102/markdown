import assert from "node:assert/strict"
import test from "node:test"

import { hashPassword, verifyPassword } from "@/lib/password"

test("password hashes verify only the original password", async () => {
  const hash = await hashPassword("correct-horse-7")
  assert.equal(await verifyPassword("correct-horse-7", hash), true)
  assert.equal(await verifyPassword("wrong-password-7", hash), false)
})
