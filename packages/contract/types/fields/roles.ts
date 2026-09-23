/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { Field } from './main.ts'
import type { RefInputVariant } from './ref.ts'
import type { NumberDisplayVariant } from './number.ts'
import type { TextDisplayVariant, TextInputVariant } from './text.ts'
import type { DateDisplayVariant, DateInputVariant } from './date.ts'
import type { EnumDisplayVariant, EnumInputVariant } from './enum.ts'
import type { BooleanDisplayVariant, BooleanInputVariant } from './boolean.ts'
import type { ImageDisplayVariant } from './image.ts'

/**
 * The variants that the display role supports for each built-in field
 * kind. Relations have none: a ref or has displays through the fields it
 * nests under `display`, and those render by their own kinds.
 */
export interface DisplayRoleVariants {
  text: TextDisplayVariant
  number: NumberDisplayVariant
  boolean: BooleanDisplayVariant
  date: DateDisplayVariant
  enum: EnumDisplayVariant
  ref: never
  has: never
  group: never
  json: never
  image: ImageDisplayVariant
}

/** The variants that the input role supports for each built-in field kind. */
export interface InputRoleVariants {
  text: TextInputVariant
  number: never
  boolean: BooleanInputVariant
  date: DateInputVariant
  enum: EnumInputVariant
  ref: RefInputVariant
  has: never
  group: never
  json: never
  image: never
}

/**
 * The open registry of field roles. Each role maps the field kinds it supports
 * to the variants that each kind accepts. A missing field kind does not support
 * the role. `never` marks a supported field kind that has no variants.
 *
 * An extension adds a role by merging it into this interface:
 *
 * ```ts
 * interface SummaryRoleVariants {
 *   text: 'excerpt' | 'html_excerpt'
 * }
 *
 * declare module '@backlit/contract' {
 *   interface FieldRoleRegistry {
 *     summary: SummaryRoleVariants
 *   }
 * }
 * ```
 *
 * The role variant maps are open too. An extension that adds a field kind can
 * add that kind to the built-in roles it supports.
 */
export interface FieldRoleRegistry {
  display: DisplayRoleVariants
  input: InputRoleVariants
}

/**
 * Creates a union of all field role names registered with the protocol.
 *
 * @example
 * ```ts
 * type RegisteredFieldRole = FieldRole
 * // 'display' | 'input'
 * ```
 */
export type FieldRole = Extract<keyof FieldRoleRegistry, string>

/**
 * Creates a union of the field kinds that one role supports.
 *
 * @example
 * ```ts
 * type DisplayFieldKinds = GetFieldKindsForRole<'display'>
 * // 'text' | 'number' | 'boolean' | 'date' | 'enum' | 'ref' | 'has' | 'group'
 * ```
 */
export type GetFieldKindsForRole<Role extends FieldRole> = Extract<
  keyof FieldRoleRegistry[Role],
  Field['kind']
>

/**
 * Creates a union of the roles that support one field kind. A role supports
 * the kind when its map contains the kind. The variant can be `never`.
 *
 * @example
 * ```ts
 * type NumberFieldRoles = GetFieldRolesForKind<'number'>
 * // 'display' | 'input'
 * ```
 */
export type GetFieldRolesForKind<Kind extends PropertyKey> = {
  [Role in FieldRole]: Kind extends keyof FieldRoleRegistry[Role] ? Role : never
}[FieldRole]

/**
 * Creates the flat union of variants that one role defines for one field kind.
 * It does not include the role name or create an object.
 *
 * @example
 * ```ts
 * type DisplayEnumVariants = GetFieldVariantsFor<'display', 'enum'>
 * // 'badge' | 'text'
 *
 * type InputNumberVariants = GetFieldVariantsFor<'input', 'number'>
 * // never
 * ```
 */
export type GetFieldVariantsFor<
  Role extends FieldRole,
  Kind extends PropertyKey,
> = Kind extends keyof FieldRoleRegistry[Role] ? FieldRoleRegistry[Role][Kind] : never

/**
 * Creates the optional role-variant properties for one field kind. A role with
 * a `never` variant does not create a property.
 *
 * @example
 * ```ts
 * type TextRoleOptions = GetFieldRoleOptionsFor<'text'>
 * // {
 * //   inputVariant?: 'input' | 'textarea'
 * // }
 *
 * type DateRoleOptions = GetFieldRoleOptionsFor<'date'>
 * // {
 * //   displayVariant?: 'date' | 'datetime' | 'time' | 'relative'
 * //   inputVariant?: 'picker' | 'input'
 * // }
 * ```
 */
export type GetFieldRoleOptionsFor<Kind extends PropertyKey> = Prettify<{
  [
    Role in GetFieldRolesForKind<Kind> as [GetFieldVariantsFor<Role, Kind>] extends [never]
      ? never
      : `${Role}Variant`
  ]?: GetFieldVariantsFor<Role, Kind>
}>
