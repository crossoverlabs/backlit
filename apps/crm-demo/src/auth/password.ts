import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto'

const keyLength = 64

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, (error, key) => (error ? reject(error) : resolve(key)))
  })
}

/** Hashes a password with a fresh salt. The result is `salt:key` in hex. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex')
  const key = await derive(password, salt)
  return `${salt}:${key.toString('hex')}`
}

/** True when the password produces the stored hash. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hex] = stored.split(':')
  if (salt === undefined || hex === undefined) return false
  const expected = Buffer.from(hex, 'hex')
  const key = await derive(password, salt)
  return key.length === expected.length && timingSafeEqual(key, expected)
}
