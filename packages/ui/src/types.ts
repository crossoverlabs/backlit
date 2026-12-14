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
 * The props of a field value: a component that shows one value of a field in
 * a value role, such as `summary` or `detail`. It is written for a specific
 * kind (`FieldValueProps<BooleanField>`), registered under that kind and the
 * role, and picked at render time by looking at `field.kind`.
 */
export type FieldValueProps<F extends Field = Field> = {
  /** The field being rendered, carrying its kind and everything that kind defines. */
  field: F
  /** The complete value prepared for this role by the server remapper. */
  value: unknown
}

/**
 * The props of a field input: a component that edits one field in an input
 * role, such as `input`. It is written for a specific kind
 * (`FieldInputProps<BooleanField>`), registered under that kind and the role,
 * and picked at render time by looking at `field.kind`.
 */
export type FieldInputProps<F extends Field = Field> = {
  /** The field being edited, carrying its kind and everything that kind defines. */
  field: F
  /**
   * The path this control's value submits under — `taxId`, `shipTo.line1`. It
   * is the name the control registers with the form, so what the form reads is
   * keyed the way the action expects it.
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
 * Every field component the app can use, keyed by field kind and role —
 * `booleanSummary`, `booleanDetail`, `booleanInput` and so on. Each entry
 * is typed for the kind and role its key names. The `input` role receives a
 * form path. Each other role receives a remapped value.
 *
 * Every key is optional so an application can supply only the ones it wants to
 * change; the built-in components fill in the rest.
 *
 * `fallbackValue` renders any field whose kind has no component for its role,
 * as plain text, so an unrecognised kind still shows something instead of
 * breaking the page. `fallbackInput` is its input-role twin: it shows the
 * current value of the form as plain text. The two cannot be one component
 * because their props differ. Both sit in the map like the others,
 * so they can be replaced the same way.
 */
export type ComponentRegistry = Partial<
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
 * The props of a block: a component that renders one node of a block kind.
 * It is written for a specific kind (`BlockProps<Blocks['note']>`),
 * registered under that kind, and picked at render time by looking at
 * `node.kind`. A block that holds other blocks renders each of its `slots`
 * with `Slot`.
 */
export type BlockProps<Node extends BlockShape = BlockShape> = {
  /** The node of the block, as the server sends it. */
  node: Node
}

/**
 * The component of each block kind, keyed by its kind. The kinds are the keys
 * of `Blocks` of `protocol`, and the component of a kind gets the node type of
 * that kind.
 *
 * Every key is optional. A block of a kind with no component renders
 * `fallbackBlock` with the node as a `BlockShape`, or nothing when the app
 * gives none. In both cases, `Slot` reports a defect that names the kind.
 *
 * @example
 * ```tsx
 * const blocks = {
 *   note: ({ node }) => <p>{node.title}</p>,
 * } satisfies BlockRegistry
 * ```
 */
export type BlockRegistry = Prettify<
  {
    [Kind in keyof Blocks]?: React.ComponentType<BlockProps<Blocks[Kind]>>
  } & {
    fallbackBlock?: React.ComponentType<BlockProps>
  }
>

/** What `BacklitProvider` gives every component below it. */
export type BacklitContextValue = {
  /** The field components, the built-in ones with the app's layered over them. */
  components: ComponentRegistry
  /** The block components of the app. `ui` has no built-in block. */
  blocks: BlockRegistry
}
