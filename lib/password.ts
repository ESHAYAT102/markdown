import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto"
import { promisify } from "node:util"

const scrypt = promisify(scryptCallback)

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex")
  const hash = (await scrypt(password, salt, 64)) as Buffer
  return `${salt}:${hash.toString("hex")}`
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hex] = stored.split(":")
  if (!salt || !hex) return false

  const expected = Buffer.from(hex, "hex")
  const actual = (await scrypt(password, salt, expected.length)) as Buffer
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
