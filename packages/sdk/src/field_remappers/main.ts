/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, FieldRole } from '@usebacklit/protocol'

import { builtinRemappers } from './builtin.ts'
import { E_MISSING_FIELD_REMAPPER, E_UNKNOWN_FIELD_REMAPPER_ROLE } from '../errors.ts'
import type { FieldRemapperMap, RegisteredFieldRemapperEntry, ReportDefect } from '../types/main.ts'

/** Owns the registered field remappers and runs them for SDK data. */
export class FieldRemappers {
  /** The complete remapper map registered for each field role. */
  #roleRemappers = new Map<FieldRole, Partial<Record<string, RegisteredFieldRemapperEntry>>>()

  /** Registers the complete built-in role maps. */
  constructor() {
    this.registerRole('summary', builtinRemappers.summary)
    this.registerRole('detail', builtinRemappers.detail)
    this.registerRole('input', builtinRemappers.input)
  }

  /**
   * Registers a complete role map. Calling it again for the same role replaces
   * the complete map. Only `role` gives the role, so a built-in remapper of
   * another role can be reused in the map.
   */
  registerRole<Role extends FieldRole>(
    role: Role,
    remappers: FieldRemapperMap<NoInfer<Role>>
  ): void {
    this.#roleRemappers.set(role, remappers)
  }

  /**
   * Adds or replaces selected remappers on an existing role. Only `role` gives
   * the role, so a built-in remapper of another role can be reused in the map.
   */
  registerRemappers<Role extends FieldRole>(
    role: Role,
    remappers: Partial<FieldRemapperMap<NoInfer<Role>>>
  ): void {
    const registered = this.#roleRemappers.get(role)

    if (registered === undefined) {
      throw new E_UNKNOWN_FIELD_REMAPPER_ROLE([role])
    }

    this.#roleRemappers.set(role, { ...registered, ...remappers })
  }

  /**
   * Returns what the kind registered in the role: its remapper and its
   * default variant. Returns `undefined` when the kind has no remapper in the
   * role.
   */
  get(role: FieldRole, kind: string): RegisteredFieldRemapperEntry | undefined {
    return this.#roleRemappers.get(role)?.[kind]
  }

  /**
   * Remaps a field from its complete record and selected value, with the
   * remapper of the kind in the role of the field node.
   */
  remapField(
    field: Field,
    record: Record<string, unknown>,
    value: unknown,
    report: ReportDefect
  ): unknown {
    const entry = this.get(field.role, field.kind)
    if (entry === undefined) {
      throw new E_MISSING_FIELD_REMAPPER([field.role, field.kind, field.name])
    }

    return entry.remap(value, field, record, this, report)
  }
}

export { builtinRemappers } from './builtin.ts'

/** The process-wide field remapper registry used by SDK builders and extensions. */
export const remappers = new FieldRemappers()
