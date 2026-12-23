/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'
import { InvalidArgumentsException } from '@poppinss/exception'
import type { ZoneAddress } from '@usebacklit/protocol'

import debug from '../debug.ts'

/**
 * Valid characters for an embed identifier or explicit embed key.
 */
const EMBED_ID_PATTERN = /^[A-Za-z0-9_-]+$/

/**
 * Number of leading SHA-256 bytes kept for each hashed embed identifier
 * (5 bytes = 40 bits = 10 lowercase hexadecimal characters).
 */
const HASH_BYTE_LENGTH = 5

/**
 * Represents a validated, URL-safe embed identifier for an embedded zone.
 *
 * Top-level embeds either preserve an explicit key verbatim via `new EmbedId(key)`
 * or hash their address via `EmbedId.fromAddress(address)`. Nested embeds derive
 * flat 10-character lowercase hexadecimal SHA-256 hashes from their parent
 * `EmbedId` via `childFromAddress` or `childFromKey`.
 *
 * @example
 * ```ts
 * const rootId = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: ['42'] })
 * const nestedId = rootId.childFromKey('breakdown')
 * ```
 */
// beacon-allow server-package-design: "Ship test factories when a consumer imports a class of the package to build on it, and uses that class in its own tests" — EmbedId is a deterministic value object constructed directly from a key or ZoneAddress with no defaults to configure, matching ZonesReference and ResponseBuilder.
export class EmbedId {
  /**
   * The validated embed identifier string.
   */
  #value: string

  /**
   * Check whether a string is a valid embed identifier or explicit embed key
   * matching `^[A-Za-z0-9_-]+$`.
   *
   * @param value - Candidate embed identifier or key
   *
   * @example
   * ```ts
   * const isValid = EmbedId.isValid('left_sidebar-1')
   * ```
   */
  static isValid(value: string): boolean {
    return typeof value === 'string' && EMBED_ID_PATTERN.test(value)
  }

  /**
   * Compute a deterministic top-level `EmbedId` for a zone address by hashing
   * `JSON.stringify([null, resource, zone, ...args])` into a 10-character
   * lowercase hexadecimal SHA-256 digest (5 bytes).
   *
   * @param address - Zone address with optional arguments
   *
   * @example
   * ```ts
   * const id = EmbedId.fromAddress({ resource: 'invoices', zone: 'totals', args: ['42'] })
   * ```
   */
  static fromAddress(address: ZoneAddress): EmbedId {
    const payload = JSON.stringify([null, address.resource, address.zone, ...(address.args ?? [])])
    const hash = EmbedId.#hash(payload)
    debug('derived top-level embed ID "%s" for "%s.%s"', hash, address.resource, address.zone)
    return new EmbedId(hash)
  }

  /**
   * Hash an input string synchronously into a 10-character lowercase
   * hexadecimal digest using SHA-256 truncated to 5 bytes.
   */
  static #hash(input: string): string {
    return bytesToHex(sha256(utf8ToBytes(input)).subarray(0, HASH_BYTE_LENGTH))
  }

  /**
   * Create an `EmbedId` from an existing embed identifier or an explicit
   * top-level key. Throws `InvalidArgumentsException` when the value does not
   * match `^[A-Za-z0-9_-]+$`.
   *
   * @param value - Valid embed identifier or explicit top-level key
   *
   * @example
   * ```ts
   * const id = new EmbedId('left')
   * ```
   */
  constructor(value: string) {
    /**
     * Reject empty strings and characters outside the URL-safe embed ID alphabet.
     */
    if (!EmbedId.isValid(value)) {
      throw new InvalidArgumentsException(
        `Invalid embed ID "${value}". Use only letters, numbers, hyphens and underscores`
      )
    }

    this.#value = value
  }

  /**
   * Compute a deterministic nested `EmbedId` under this parent embed ID for a
   * zone address by hashing `JSON.stringify([parentEmbedId, [resource, zone, ...args]])`.
   *
   * @param address - Child zone address with optional arguments
   *
   * @example
   * ```ts
   * const childId = parentId.childFromAddress({ resource: 'invoices', zone: 'lines', args: ['42'] })
   * ```
   */
  childFromAddress(address: ZoneAddress): EmbedId {
    const payload = JSON.stringify([
      this.#value,
      [address.resource, address.zone, ...(address.args ?? [])],
    ])
    const hash = EmbedId.#hash(payload)
    debug(
      'derived nested embed ID "%s" for "%s.%s" under "%s"',
      hash,
      address.resource,
      address.zone,
      this.#value
    )
    return new EmbedId(hash)
  }

  /**
   * Compute a deterministic nested `EmbedId` under this parent embed ID for an
   * explicit key by validating the key and hashing `JSON.stringify([parentEmbedId, key])`.
   *
   * @param key - Explicit child embed key matching `^[A-Za-z0-9_-]+$`
   *
   * @example
   * ```ts
   * const childId = parentId.childFromKey('left')
   * ```
   */
  childFromKey(key: string): EmbedId {
    /**
     * Reject invalid explicit keys before hashing them into the nested path.
     */
    if (!EmbedId.isValid(key)) {
      throw new InvalidArgumentsException(
        `Invalid embed ID "${key}". Use only letters, numbers, hyphens and underscores`
      )
    }

    const payload = JSON.stringify([this.#value, key])
    const hash = EmbedId.#hash(payload)
    debug('derived nested embed ID "%s" for key "%s" under "%s"', hash, key, this.#value)
    return new EmbedId(hash)
  }

  /**
   * Return whether this embed ID has the same string value as another
   * `EmbedId` or string.
   *
   * @param other - Another `EmbedId` or embed identifier string
   *
   * @example
   * ```ts
   * const isSame = id.equals('left')
   * ```
   */
  equals(other: EmbedId | string): boolean {
    const otherValue = other instanceof EmbedId ? other.#value : other
    return this.#value === otherValue
  }

  /**
   * Return the embed identifier string.
   *
   * @example
   * ```ts
   * const idString = id.toString()
   * ```
   */
  toString(): string {
    return this.#value
  }

  /**
   * Serialize the embed identifier to its string value for JSON output.
   *
   * @example
   * ```ts
   * const serialized = JSON.stringify({ id })
   * ```
   */
  toJSON(): string {
    return this.#value
  }
}
