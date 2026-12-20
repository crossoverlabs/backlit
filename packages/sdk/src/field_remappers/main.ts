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
 * Register remappers by role and field kind, then use them to normalize field
 * values.
 */
export class FieldRemappers {
  /**
   * Registered field kinds and their remappers, grouped by role.
   */
  #roleRemappers = new Map<FieldRole, Map<string, RegisteredFieldRemapperEntry>>()

  /**
   * Register remappers for the built-in roles.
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
   * Register all remappers for a role, replacing any previous registration. The
   * `role` argument determines where to register them, so you can reuse
   * remappers from other roles.
   *
   * @param role - Role to register these remappers for
   * @param entries - Remappers and default variants by field kind
   *
   * @example
   * ```ts
   * remappers.registerRole('summary', builtinRemappers.summary)
   * ```
   */
  registerRole<Role extends FieldRole>(role: Role, entries: FieldRemapperMap<NoInfer<Role>>): void {
    const kindMap = new Map<string, RegisteredFieldRemapperEntry>()
    for (const [kind, entry] of Object.entries(entries) as [
      string,
      RegisteredFieldRemapperEntry | undefined,
    ][]) {
      if (entry !== undefined) {
        kindMap.set(kind, entry)
      }
    }

    if (debug.enabled) {
      debug(
        '%s role "%s" for field kinds %O',
        this.#roleRemappers.has(role) ? 'replacing' : 'adding',
        role,
        [...kindMap.keys()]
      )
    }

    this.#roleRemappers.set(role, kindMap)
  }

  /**
   * Add or replace individual remappers for a registered role. You can reuse
   * remappers from other roles. An unregistered role throws
   * `InvalidArgumentsException`.
   *
   * @param role - The registered role to add the remappers to
   * @param entries - Entries to add or replace, keyed by field kind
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
    entries: Partial<FieldRemapperMap<NoInfer<Role>>>
  ): void {
    const registered = this.#roleRemappers.get(role)
    if (registered === undefined) {
      throw new InvalidArgumentsException(
        `Cannot register remappers for field role "${role}". Register the complete role first ` +
          'with remappers.registerRole().'
      )
    }

    const updated = new Map(registered)
    for (const [kind, entry] of Object.entries(entries) as [
      string,
      RegisteredFieldRemapperEntry | undefined,
    ][]) {
      if (entry !== undefined) {
        updated.set(kind, entry)
      }
    }

    if (debug.enabled) {
      debug('registering remappers for role "%s" and field kinds %O', role, Object.keys(entries))
    }

    this.#roleRemappers.set(role, updated)
  }

  /**
   * Return the remapper and default variant for this role and field kind, or
   * `null` if no remapper is registered.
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
    return this.#roleRemappers.get(role)?.get(kind) ?? null
  }

  /**
   * Like `get`, but throw `RuntimeException` when no remapper is registered.
   * The error identifies the role, field kind and field name.
   *
   * @param role - The role of the field node
   * @param kind - The kind of the field
   * @param name - Field name to include in error messages
   *
   * @example
   * ```ts
   * const entry = remappers.getOrFail('summary', 'boolean', 'isPaid')
   * ```
   */
  getOrFail(role: FieldRole, kind: string, name: string): RegisteredFieldRemapperEntry {
    const entry = this.get(role, kind)
    if (entry === null) {
      throw new RuntimeException(
        `No remapper for role "${role}" and field kind "${kind}" (field "${name}"). Register ` +
          'one with remappers.registerRole() or remappers.registerRemappers().'
      )
    }

    return entry
  }

  /**
   * Read the field’s value from the record and pass it to the remapper for
   * this field’s role and kind. Throw `RuntimeException` if no remapper is
   * registered.
   *
   * @param field - Field node that specifies the role, kind and name
   * @param record - The whole record
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const value = remappers.remapField(node, record, report)
   * ```
   */
  remapField(field: Field, record: Record<string, unknown>, report: ReportDefect): unknown {
    const entry = this.getOrFail(field.role, field.kind, field.name)
    return entry.remap(record[field.name], field, record, this, report)
  }
}

export { builtinRemappers } from './builtin.ts'

/** The process-wide field remapper registry used by SDK builders and extensions. */
export const remappers = new FieldRemappers()
