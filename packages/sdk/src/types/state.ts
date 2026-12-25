/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RawStateValue } from '@usebacklit/protocol'

/**
 * Contract for one URL state entry declared on a view or zone with `.state(...)`.
 * Implementations parse the raw URL transport value (`string`, `string[]`,
 * nested `RawStateRecord`, or `undefined` when absent) into the typed value
 * exposed on `ctx.state`.
 *
 * @example
 * ```ts
 * const pageState: StateDefinitionContract<number> = {
 *   parse(raw) {
 *     const parsed = typeof raw === 'string' ? Number.parseInt(raw, 10) : Number.NaN
 *     return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1
 *   },
 * }
 * ```
 */
export interface StateDefinitionContract<Value = unknown> {
  /**
   * Parse the raw URL transport value into the typed state value exposed on
   * `ctx.state`.
   *
   * @param raw - The raw URL value for this key, or `undefined` when absent
   *
   * @example
   * ```ts
   * const page = pageState.parse('2')
   * ```
   */
  parse: (raw: RawStateValue | undefined) => Value
}

/**
 * Map of state keys to their `StateDefinitionContract` parsers passed to
 * `ViewDefinition.state(...)` or `ZoneDefinition.state(...)`.
 *
 * @example
 * ```ts
 * const stateDefinitions: StateDefinitions = {
 *   page: { parse: (raw) => (typeof raw === 'string' ? Number(raw) : 1) },
 * }
 * ```
 */
export type StateDefinitions = Readonly<Record<string, StateDefinitionContract>>

/**
 * Extract the parsed `Value` type returned by a `StateDefinitionContract`.
 *
 * @example
 * ```ts
 * type PageValue = InferStateValue<StateDefinitionContract<number>>
 * // number
 * ```
 */
export type InferStateValue<Definition> =
  Definition extends StateDefinitionContract<infer Value> ? Value : never

/**
 * Parsed state object exposed on `ctx.state` for a view or zone. Resolves to
 * `Record<string, never>` when no state definitions are declared, and a
 * read-only record of inferred parsed values otherwise.
 *
 * @example
 * ```ts
 * type IndexState = ParsedState<{ page: StateDefinitionContract<number> }>
 * // { readonly page: number }
 * ```
 */
export type ParsedState<Definitions extends StateDefinitions> = [keyof Definitions] extends [never]
  ? Record<string, never>
  : { readonly [Key in keyof Definitions]: InferStateValue<Definitions[Key]> }
