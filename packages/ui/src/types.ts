/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Prettify } from '@poppinss/types'
import type {
  Blocks,
  BlockShape,
  Field,
  FieldRole,
  GetFieldKindsForRole,
} from '@usebacklit/protocol'

/**
 * Props for a component that displays a field value. The registry selects the
 * component by field kind and role, such as a boolean in the summary role.
 */
export type FieldValueProps<F extends Field = Field> = {
  /** The field being rendered, carrying its kind and everything that kind defines. */
  field: F
  /** The plain value. FieldValue applies the record’s options to field. */
  value: unknown
}

/**
 * Props for a component that edits a field. The registry selects the input
 * component by field kind.
 */
export type FieldInputProps<F extends Field = Field> = {
  /** The field being edited, carrying its kind and everything that kind defines. */
  field: F
  /**
   * The form path for this value, such as `taxId` or `shipTo.line1`.
   * Register the control at the path the action expects.
   */
  name: string
  /** Whether the control is disabled, by its enable condition or by its parent. */
  disabled?: boolean
}

/**
 * Gets the component contract for one role and field-kind combination. The
 * `input` role edits a value in a form and gets `FieldInputProps`. Each other
 * role shows a value and gets `FieldValueProps`.
 *
 * @example
 * ```ts
 * type BooleanSummaryComponent = GetFieldComponentFor<'summary', 'boolean'>
 * // React.ComponentType<FieldValueProps<BooleanField & { role: 'summary' }>>
 *
 * type BooleanInputComponent = GetFieldComponentFor<'input', 'boolean'>
 * // React.ComponentType<FieldInputProps<BooleanField & { role: 'input' }>>
 * ```
 */
export type GetFieldComponentFor<
  Role extends FieldRole,
  Kind extends GetFieldKindsForRole<Role>,
> = Role extends 'input'
  ? React.ComponentType<FieldInputProps<Extract<Field, { kind: Kind; role: Role }>>>
  : React.ComponentType<FieldValueProps<Extract<Field, { kind: Kind; role: Role }>>>

/**
 * Creates the complete component map for one field role. Each key joins the
 * field kind and role, such as `booleanSummary`, `booleanDetail` or
 * `booleanInput`.
 *
 * @example
 * ```ts
 * const printComponents = {
 *   booleanPrint: BooleanPrint,
 * } satisfies FieldRoleComponentMap<'print'>
 * ```
 */
export type FieldRoleComponentMap<Role extends FieldRole> = Prettify<{
  [Kind in GetFieldKindsForRole<Role> as `${Kind}${Capitalize<Role>}`]: GetFieldComponentFor<
    Role,
    Kind
  >
}>

/** Turns the union of registered role maps into one component registry. */
type MergeFieldRoleComponentMaps<Maps> = (
  Maps extends unknown ? (map: Maps) => void : never
) extends (map: infer Merged) => void
  ? Merged
  : never

/**
 * Props for a block component. Register the component under its node kind and
 * use `Slot` to render nested content.
 */
export type BlockProps<Node extends BlockShape = BlockShape> = {
  /** The node of the block, as the server sends it. */
  node: Node
}

/**
 * Override individual built-in components or register new ones. Field keys
 * combine kind and role, as in `booleanSummary` and `booleanInput`. Inputs
 * receive a form path. Other roles receive a normalized value. Each block key
 * matches its node kind and determines its node type.
 *
 * If a field component is missing, `fallbackValue` displays the value and
 * `fallbackInput` displays the current form value. Both default to plain text.
 * For an unknown block, `Slot` reports a defect and passes the node to
 * `fallbackBlock` as a `BlockShape`. Without a block fallback, the slot skips
 * that block.
 *
 * @example
 * ```tsx
 * const components = {
 *   note: ({ node }) => <p>{node.title}</p>,
 * } satisfies ComponentRegistry
 * ```
 */
export type ComponentRegistry = Partial<
  Prettify<
    MergeFieldRoleComponentMaps<
      {
        [Role in FieldRole]: FieldRoleComponentMap<Role>
      }[FieldRole]
    > & {
      [Kind in keyof Blocks]: React.ComponentType<BlockProps<Blocks[Kind]>>
    } & {
      fallbackValue: React.ComponentType<FieldValueProps>
      fallbackInput: React.ComponentType<FieldInputProps>
      fallbackBlock: React.ComponentType<BlockProps>
    }
  >
>

/** Context available to descendants of `BacklitProvider`. */
export type BacklitContextValue = {
  /** Built-in field components plus the field and block components the app supplies. */
  components: ComponentRegistry
}
