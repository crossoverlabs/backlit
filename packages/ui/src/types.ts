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
 */
export type FieldRoleComponentMap<Role extends FieldRole> = Prettify<{
  [Kind in GetFieldKindsForRole<Role> as `${Kind}${Capitalize<Role>}`]: GetFieldComponentFor<
    Role,
    Kind
  >
}>

/** Turns the union of registered role maps into one field registry. */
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
 * Override individual built-in field components or register new ones. Keys
 * combine kind and role, as in `booleanSummary` and `booleanInput`.
 *
 * If a field component is missing, `fallbackValue` displays the value and
 * `fallbackInput` displays the current form value. Both default to plain text.
 */
export type FieldRegistry = Partial<
  Prettify<
    MergeFieldRoleComponentMaps<
      {
        [Role in FieldRole]: FieldRoleComponentMap<Role>
      }[FieldRole]
    > & {
      fallbackValue: React.ComponentType<FieldValueProps>
      fallbackInput: React.ComponentType<FieldInputProps>
    }
  >
>

/**
 * Register block components keyed by their protocol node kind. For an unknown
 * block, `Slot` reports a defect and passes the node to `fallback` as a
 * `BlockShape`, or skips the block if no fallback is registered.
 */
export type BlockRegistry = Partial<
  Prettify<
    {
      [Kind in keyof Blocks]: React.ComponentType<BlockProps<Blocks[Kind]>>
    } & {
      fallback: React.ComponentType<BlockProps>
    }
  >
>

/** Context available to descendants of `BacklitProvider`. */
export type BacklitContextValue = {
  /** Built-in field components plus any overrides supplied to `BacklitProvider`. */
  fields: FieldRegistry
  /** Built-in block components plus any overrides supplied to `BacklitProvider`. */
  blocks: BlockRegistry
}
