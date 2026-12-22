/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneAddress } from '@usebacklit/protocol'

/**
 * Normalizes a `ZoneAddress` for query keys and cache matching.
 *
 * Treats omitted `args` and `args: []` identically so a zone matches
 * regardless of whether the server or caller omitted empty arguments.
 */
export class ZoneQueryAddress {
  readonly #resource: string
  readonly #zone: string
  readonly #args: readonly string[]

  constructor(address: ZoneAddress) {
    this.#resource = address.resource
    this.#zone = address.zone
    this.#args = address.args ?? []
  }

  /** Percent-encode resource, zone, and args into one unambiguous query key segment. */
  toKey(): string {
    return [this.#resource, this.#zone, ...this.#args].map(encodeURIComponent).join('/')
  }

  /**
   * Return true when `other` is a `ZoneAddress` with the same `resource`,
   * `zone`, and normalized `args`.
   */
  matches(other: unknown): boolean {
    const isRecord = typeof other === 'object' && other !== null && !Array.isArray(other)
    if (!isRecord) {
      return false
    }

    const candidate = other as Partial<ZoneAddress>
    const hasMatchingResourceAndZone =
      candidate.resource === this.#resource && candidate.zone === this.#zone
    if (!hasMatchingResourceAndZone) {
      return false
    }

    const hasValidArgs = candidate.args === undefined || Array.isArray(candidate.args)
    if (!hasValidArgs) {
      return false
    }

    const candidateArgs = candidate.args ?? []
    if (candidateArgs.length !== this.#args.length) {
      return false
    }

    return this.#args.every((arg, index) => candidateArgs[index] === arg)
  }
}
