/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from './main.ts'
import type { BooleanDetailVariant, BooleanInputVariant, BooleanSummaryVariant } from './boolean.ts'
import type { TextDetailVariant, TextInputVariant, TextSummaryVariant } from './text.ts'
import type { NumberDetailVariant, NumberInputVariant, NumberSummaryVariant } from './number.ts'

/**
 * The Summary role variants of each built-in field kind. The summary role
 * shows the value of a field in a list-style view, such as a table or a
 * timeline. It is the default role of those views.
 */
export interface SummaryRoleVariants {
  boolean: BooleanSummaryVariant
  text: TextSummaryVariant
  number: NumberSummaryVariant
}

/**
 * The Detail role variants of each built-in field kind. The detail role shows
 * the value of a field on the page of one record, usually the show page that
 * uses the datalist block. The value shows in full, no matter its length.
 */
export interface DetailRoleVariants {
  boolean: BooleanDetailVariant
  text: TextDetailVariant
  number: NumberDetailVariant
}

/**
 * The Input role variants of each built-in field kind. The input role lets the
 * user edit the value of a field in a form.
 */
export interface InputRoleVariants {
  boolean: BooleanInputVariant
  text: TextInputVariant
  number: NumberInputVariant
}

/**
 * The open registry of field roles. Each role maps the field kinds it supports
 * to the variants that each kind accepts. A missing field kind does not support
 * the role. `never` marks a supported field kind that has no variants.
 *
 * An extension adds a role by merging it into this interface:
 *
 * ```ts
 * export interface BooleanPrintVariants {
 *   yes_no: 'yes_no'
 *   check: 'check'
 * }
 *
 * export type BooleanPrintVariant = BooleanPrintVariants[keyof BooleanPrintVariants]
 *
 * export interface PrintRoleVariants {
 *   boolean: BooleanPrintVariant
 * }
 *
 * declare module '@usebacklit/protocol' {
 *   interface FieldRoleRegistry {
 *     print: PrintRoleVariants
 *   }
 * }
 * ```
 *
 * The role variant maps are open too. An extension that adds a field kind can
 * add that kind to the built-in roles it supports. Declare the variants of a
 * role as an exported interface, and derive the union from its keys, so that
 * other packages can add to them.
 */
export interface FieldRoleRegistry {
  summary: SummaryRoleVariants
  detail: DetailRoleVariants
  input: InputRoleVariants
}

/**
 * Creates a union of all field role names registered with the protocol.
 *
 * @example
 * ```ts
 * type RegisteredFieldRole = FieldRole
 * // 'summary' | 'detail' | 'input'
 * ```
 */
export type FieldRole = Extract<keyof FieldRoleRegistry, string>

/**
 * Creates a union of the field kinds that one role supports.
 *
 * @example
 * ```ts
 * type SummaryFieldKinds = GetFieldKindsForRole<'summary'>
 * // 'boolean'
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
 * type BooleanFieldRoles = GetFieldRolesForKind<'boolean'>
 * // 'summary' | 'detail' | 'input'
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
 * type BooleanSummaryVariants = GetFieldVariantsFor<'summary', 'boolean'>
 * // 'check' | 'badge'
 * ```
 */
export type GetFieldVariantsFor<
  Role extends FieldRole,
  Kind extends PropertyKey,
> = Kind extends keyof FieldRoleRegistry[Role] ? FieldRoleRegistry[Role][Kind] : never

/**
 * Creates the role and the variant that a field node of one kind carries. It
 * is a union with one member for each role that supports the kind, so a node
 * with `role: 'summary'` accepts only the Summary role variants of the kind.
 * A role whose variants are `never` creates a member with no `variant`.
 *
 * The server picks the role and the variant. The UI renders the node with the
 * component of its kind and role, and does not pick anything.
 *
 * @example
 * ```ts
 * type BooleanRoleAndVariant = GetFieldRoleAndVariantFor<'boolean'>
 * // | { role: 'summary'; variant: 'check' | 'badge' }
 * // | { role: 'detail'; variant: 'check' | 'badge' }
 * // | { role: 'input'; variant: 'checkbox' | 'toggle' }
 * ```
 */
export type GetFieldRoleAndVariantFor<Kind extends PropertyKey> = {
  [Role in GetFieldRolesForKind<Kind>]: [GetFieldVariantsFor<Role, Kind>] extends [never]
    ? { role: Role }
    : { role: Role; variant: GetFieldVariantsFor<Role, Kind> }
}[GetFieldRolesForKind<Kind>]
