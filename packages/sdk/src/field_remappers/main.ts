/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException, RuntimeException } from '@poppinss/exception'
import type { Field, FieldRole } from '@usebacklit/protocol'

import debug from '../debug.ts'
import { builtinRemappers } from './builtin.ts'
import type { FieldRemapperMap, RegisteredFieldRemapperEntry, ReportDefect } from '../types/main.ts'

/**
 * Owns the registered field remappers and runs them for SDK data.
 */
export class FieldRemappers {
  /**
   * The complete remapper map registered for each field role
   */
  #roleRemappers = new Map<FieldRole, Partial<Record<string, RegisteredFieldRemapperEntry>>>()

  /**
   * Registers the complete built-in role maps.
   *
   * @example
   * ```ts
   * const registry = new FieldRemappers()
   * ```
   */
  constructor() {
    this.registerRole('summary', builtinRemappers.summary)
    this.registerRole('detail', builtinRemappers.detail)
    this.registerRole('input', builtinRemappers.input)
  }

  /**
   * Registers a complete role map. Calling it again for the same role replaces
   * the complete map. Only `role` gives the role, so a built-in remapper of
   * another role can be reused in the map.
   *
   * @param role - The role that the map converts values for
   * @param remappers - The remapper and the default variant of each kind in the role
   *
   * @example
   * ```ts
   * remappers.registerRole('print', { ...builtinRemappers.summary })
   * ```
   */
  registerRole<Role extends FieldRole>(
    role: Role,
    remappers: FieldRemapperMap<NoInfer<Role>>
  ): void {
    /**
     * The list of kinds takes work to build, so it is built only when the
     * log is on
     */
    if (debug.enabled) {
      debug(
        '%s role "%s" with the kinds %O',
        this.#roleRemappers.has(role) ? 'replacing' : 'adding',
        role,
        Object.keys(remappers)
      )
    }

    this.#roleRemappers.set(role, remappers)
  }

  /**
   * Adds or replaces selected remappers on an existing role. Only `role` gives
   * the role, so a built-in remapper of another role can be reused in the map.
   *
   * It throws `InvalidArgumentsException` when the role is not registered.
   *
   * @param role - The registered role to add the remappers to
   * @param remappers - The remapper and the default variant of each kind to add or replace
   *
   * @example
   * ```ts
   * remappers.registerRemappers('summary', {
   *   boolean: { ...builtinRemappers.summary.boolean, remap: readYesNo },
   * })
   * ```
   */
  registerRemappers<Role extends FieldRole>(
    role: Role,
    remappers: Partial<FieldRemapperMap<NoInfer<Role>>>
  ): void {
    const registered = this.#roleRemappers.get(role)

    /**
     * A role must be registered whole before it gets single remappers
     */
    if (registered === undefined) {
      throw new InvalidArgumentsException(
        `Cannot register remappers for field role "${role}". Register the complete role first ` +
          'with remappers.registerRole().'
      )
    }

    /**
     * The list of kinds takes work to build, so it is built only when the
     * log is on
     */
    if (debug.enabled) {
      debug('adding to role "%s" the kinds %O', role, Object.keys(remappers))
    }

    this.#roleRemappers.set(role, { ...registered, ...remappers })
  }

  /**
   * Returns what the kind registered in the role: its remapper and its
   * default variant. Returns `null` when the kind has no remapper in the
   * role.
   *
   * @param role - The role of the field node
   * @param kind - The kind of the field
   *
   * @example
   * ```ts
   * const entry = remappers.get('summary', 'boolean')
   * ```
   */
  get(role: FieldRole, kind: string): RegisteredFieldRemapperEntry | null {
    return this.#roleRemappers.get(role)?.[kind] ?? null
  }

  /**
   * Returns what the kind registered in the role, as `get` does. It throws
   * `RuntimeException` when the kind has no remapper in the role. The message
   * names the role, the kind and the field.
   *
   * @param role - The role of the field node
   * @param kind - The kind of the field
   * @param name - The name of the field, for the message of the error
   *
   * @example
   * ```ts
   * const entry = remappers.getOrFail('summary', 'boolean', 'isPaid')
   * ```
   */
  getOrFail(role: FieldRole, kind: string, name: string): RegisteredFieldRemapperEntry {
    const entry = this.get(role, kind)

    /**
     * The kind has no remapper in the role
     */
    if (entry === null) {
      throw new RuntimeException(
        `No remapper for role "${role}" and field kind "${kind}" (field "${name}"). Register ` +
          'one with remappers.registerRole() or remappers.registerRemappers().'
      )
    }

    return entry
  }

  /**
   * Remaps a field from its complete record and selected value, with the
   * remapper of the kind in the role of the field node.
   *
   * It throws `RuntimeException` when the kind has no remapper in the role.
   *
   * @param field - The node of the field, which gives its role and its kind
   * @param record - The whole record
   * @param value - The raw value of the field in the record
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const value = remappers.remapField(node, record, record[node.name], report)
   * ```
   */
  remapField(
    field: Field,
    record: Record<string, unknown>,
    value: unknown,
    report: ReportDefect
  ): unknown {
    const entry = this.getOrFail(field.role, field.kind, field.name)
    return entry.remap(value, field, record, this, report)
  }
}

export { builtinRemappers } from './builtin.ts'

/** The process-wide field remapper registry used by SDK builders and extensions. */
export const remappers = new FieldRemappers()
