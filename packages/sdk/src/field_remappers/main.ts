/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, FieldRole } from '@backlit/contract'

import { remapInputRef } from './input/ref.ts'
import { remapInputHas } from './input/has.ts'
import { remapInputText } from './input/text.ts'
import { remapInputDate } from './input/date.ts'
import { remapInputEnum } from './input/enum.ts'
import { remapDisplayRef } from './display/ref.ts'
import { remapDisplayHas } from './display/has.ts'
import { remapInputGroup } from './input/group.ts'
import { remapInputNumber } from './input/number.ts'
import { remapDisplayText } from './display/text.ts'
import { remapDisplayDate } from './display/date.ts'
import { remapDisplayEnum } from './display/enum.ts'
import { remapInputBoolean } from './input/boolean.ts'
import { remapDisplayGroup } from './display/group.ts'
import { remapDisplayNumber } from './display/number.ts'
import { remapDisplayBoolean } from './display/boolean.ts'
import { E_MISSING_FIELD_REMAPPER, E_UNKNOWN_FIELD_REMAPPER_ROLE } from '../errors.ts'
import type { FieldRemapperFallbackRole, FieldRemapperMap, ReportDefect } from '../types.ts'

/** Owns the registered field remappers and runs them for SDK data. */
export class FieldRemappers {
  /** The complete remapper map registered for each field role. */
  #roleRemappers = new Map<FieldRole, Record<string, unknown>>()

  /** Registers the complete built-in role maps. */
  constructor() {
    this.registerRole('display', {
      text: remapDisplayText,
      number: remapDisplayNumber,
      boolean: remapDisplayBoolean,
      date: remapDisplayDate,
      enum: remapDisplayEnum,
      ref: remapDisplayRef,
      has: remapDisplayHas,
      group: remapDisplayGroup,
    })

    this.registerRole('input', {
      text: remapInputText,
      number: remapInputNumber,
      boolean: remapInputBoolean,
      date: remapInputDate,
      enum: remapInputEnum,
      ref: remapInputRef,
      has: remapInputHas,
      group: remapInputGroup,
    })
  }

  /**
   * Registers a complete role map. Calling it again for the same role replaces
   * the complete map.
   */
  registerRole<Role extends FieldRole>(role: Role, remappers: FieldRemapperMap<Role>): void {
    this.#roleRemappers.set(role, remappers)
  }

  /** Adds or replaces selected remappers on an existing role. */
  registerRemappers<Role extends FieldRole>(
    role: Role,
    remappers: Partial<FieldRemapperMap<Role>>
  ): void {
    const registered = this.#roleRemappers.get(role)

    if (registered === undefined) {
      throw new E_UNKNOWN_FIELD_REMAPPER_ROLE([role])
    }

    this.#roleRemappers.set(role, { ...registered, ...remappers })
  }

  /**
   * Remaps a field from its complete record and selected value. The main role
   * is tried first. When it has no remapper for the field kind, the defect is
   * reported and the built-in fallback role is used.
   */
  remapField<Role extends FieldRole>(
    field: Field,
    record: Record<string, unknown>,
    value: unknown,
    role: Role,
    fallbackRole: FieldRemapperFallbackRole,
    report: ReportDefect
  ): unknown {
    const remap = this.#roleRemappers.get(role)?.[field.kind]
    if (typeof remap === 'function') {
      return remap(value, field, record, this, report)
    }

    report(
      `role "${role}" has no remapper for field kind "${field.kind}"; ` +
        `using the "${fallbackRole}" fallback`
    )

    const fallback = this.#roleRemappers.get(fallbackRole)?.[field.kind]
    if (typeof fallback !== 'function') {
      throw new E_MISSING_FIELD_REMAPPER([fallbackRole, field.kind, field.name])
    }

    return fallback(value, field, record, this, report)
  }

  /**
   * Remaps a form's partial initial data through its default role or the role
   * selected for each field. The input role recovers a missing role remapper.
   * Undeclared keys pass through because they can hold server values that have
   * no field.
   */
  remapFormInitialData(
    fields: Field[],
    input: Record<string, unknown>,
    defaultRole: FieldRole,
    roleOverrides: Partial<Record<string, FieldRole>>,
    onDefect: (field: Field, value: unknown, reason: string) => void
  ): Record<string, unknown> {
    const remapped: Record<string, unknown> = { ...input }

    for (const field of fields) {
      if (!Object.hasOwn(input, field.name)) {
        continue
      }

      const raw = input[field.name]
      const role = roleOverrides[field.name] ?? defaultRole
      const value = this.remapField(field, input, raw, role, 'input', (reason) => {
        onDefect(field, raw, reason)
        return undefined
      })

      if (value === undefined) {
        delete remapped[field.name]
      } else {
        remapped[field.name] = value
      }
    }

    return remapped
  }

  /**
   * Remaps a complete record through its default role or the role selected for
   * each field. The display role recovers a missing role remapper. Undeclared
   * keys are omitted. Each remapper decides how to handle a missing selected
   * key.
   */
  remapDisplayRecord(
    fields: Field[],
    record: Record<string, unknown>,
    defaultRole: FieldRole,
    roleOverrides: Partial<Record<string, FieldRole>>,
    onDefect: (field: Field, value: unknown, reason: string) => void
  ): Record<string, unknown> {
    const remapped: Record<string, unknown> = {}

    for (const field of fields) {
      const raw = record[field.name]
      const role = roleOverrides[field.name] ?? defaultRole
      const value = this.remapField(field, record, raw, role, 'display', (reason) => {
        onDefect(field, raw, reason)
        return undefined
      })

      if (value !== undefined) {
        remapped[field.name] = value
      }
    }

    return remapped
  }
}

/** The process-wide field remapper registry used by SDK builders and extensions. */
export const remappers = new FieldRemappers()
