/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ExtractStateBindings, StateAtoms } from '../types.ts'

/**
 * What a zone resolver gets for one embedded zone ([[0208]]): the zone's ID
 * and the bindings of its state atoms.
 *
 * The state atoms registered on the zone live under the zone's own scope
 * ([[0123]]): inside each keyword's group, their values sit under the zone's
 * ID, so changing one requests only this zone. The ID is known only when the
 * zone is embedded, so the definition makes one builder for each resolution.
 */
export class ZoneBuilder<Atoms extends StateAtoms = {}> {
  /** The zone's namespace in the page URL, and how a refresh asks for it. */
  readonly id: string

  /** The state atoms registered on this zone, keyed by code-side handles. */
  #atoms: Atoms

  /** The minted bindings, one set per zone, so every placement is one identity. */
  #bindings: ExtractStateBindings<Atoms> | undefined

  constructor(id: string, atoms?: Atoms) {
    this.id = id
    this.#atoms = atoms ?? ({} as Atoms)
  }

  /**
   * The registered atoms as bindings, each under this zone's scope
   * ([[0123]]). Builders place a binding and `ctx.parse` reads the whole
   * set. Only registered handles compile, so a state the zone never
   * registered is a type error, not a runtime one.
   */
  get state(): ExtractStateBindings<Atoms> {
    this.#bindings ??= Object.fromEntries(
      Object.entries(this.#atoms).map(([key, atom]) => [key, { atom, zone: this.id }])
    ) as ExtractStateBindings<Atoms>

    return this.#bindings
  }
}
