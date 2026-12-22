/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'

import debug from '../debug.ts'

/**
 * Tracks the chain of active zones on a request `Context`, verifies that
 * entering a zone does not create a circular chain, and clones its chain for
 * child contexts so concurrent sibling branches stay isolated.
 *
 * @example
 * ```ts
 * ctx.zonesReference.track('invoices', 'payments')
 * ctx.zonesReference.assertNotCircular('invoices', 'breakdown')
 * ```
 */
// beacon-allow server-package-design: "Ship test factories when a consumer imports a class of the package to build on it, and uses that class in its own tests" — ZonesReference takes no constructor arguments and is already initialized on contexts created by ContextFactory, so a separate factory adds no defaults.
export class ZonesReference {
  /**
   * Ordered keys (`${resource}.${zone}`) of the zones tracked in this chain.
   */
  #zones: Set<string> = new Set()

  /**
   * Return whether the zone is already tracked in this chain.
   *
   * @param resource - Resource name
   * @param zone - Zone name within the resource
   *
   * @example
   * ```ts
   * const isTracked = ctx.zonesReference.has('invoices', 'payments')
   * ```
   */
  has(resource: string, zone: string): boolean {
    return this.#zones.has(`${resource}.${zone}`)
  }

  /**
   * Throw `RuntimeException` when the zone is already tracked in this chain.
   *
   * @param resource - Resource name
   * @param zone - Zone name within the resource
   *
   * @example
   * ```ts
   * ctx.zonesReference.assertNotCircular('invoices', 'payments')
   * ```
   */
  assertNotCircular(resource: string, zone: string): void {
    const zoneKey = `${resource}.${zone}`

    /**
     * Reject direct and indirect zone embed cycles regardless of arguments.
     */
    if (this.#zones.has(zoneKey)) {
      const chain = [...this.#zones, zoneKey].join(' -> ')
      debug('circular zone embed detected: %s', chain)
      throw new RuntimeException(
        `Circular zone embed detected for "${zoneKey}" (${chain}). Remove the cycle between embedded zones`
      )
    }
  }

  /**
   * Verify that the zone is not already in this chain and record it. Throws
   * `RuntimeException` if tracking the zone would form a cycle.
   *
   * @param resource - Resource name
   * @param zone - Zone name within the resource
   *
   * @example
   * ```ts
   * ctx.zonesReference.track('invoices', 'payments')
   * ```
   */
  track(resource: string, zone: string): void {
    this.assertNotCircular(resource, zone)
    const zoneKey = `${resource}.${zone}`
    this.#zones.add(zoneKey)
    debug('tracking zone "%s" (depth %d)', zoneKey, this.#zones.size)
  }

  /**
   * Return the tracked zone keys (`${resource}.${zone}`) in outer-to-inner
   * order as a frozen array.
   *
   * @example
   * ```ts
   * const chain = ctx.zonesReference.toArray()
   * ```
   */
  toArray(): readonly string[] {
    return Object.freeze([...this.#zones])
  }

  /**
   * Create an independent copy carrying the currently tracked zone chain so
   * child contexts and concurrent sibling branches do not mutate each other.
   *
   * @example
   * ```ts
   * const childReference = ctx.zonesReference.clone()
   * ```
   */
  clone(): ZonesReference {
    const copy = new ZonesReference()
    this.#zones.forEach((zoneKey) => {
      copy.#zones.add(zoneKey)
    })
    return copy
  }
}
