import { promisify } from 'node:util'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keyLength: number
) => Promise<Buffer>

/**
 * Hashes passwords with the scrypt function of Node. A hash keeps its salt:
 * `scrypt$<salt>$<key>`, both in base64. The comparison takes the same time
 * for every key, so the time does not show how much of a key matched.
 */
export class PasswordHasher {
  /** The length of the derived key in bytes. */
  static readonly KEY_LENGTH = 64

  /** Returns a new hash of the password, with a new random salt. */
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16)
    const key = await scryptAsync(password, salt, PasswordHasher.KEY_LENGTH)
    return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
  }

  /** Returns `true` when the password matches the hash. */
  async verify(hash: string, password: string): Promise<boolean> {
    const [algorithm, salt, key] = hash.split('$')
    if (algorithm !== 'scrypt' || salt === undefined || key === undefined) {
      return false
    }

    const expected = Buffer.from(key, 'base64')
    const actual = await scryptAsync(password, Buffer.from(salt, 'base64'), expected.length)
    return timingSafeEqual(actual, expected)
  }
}
