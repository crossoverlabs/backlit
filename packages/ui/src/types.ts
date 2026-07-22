/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Field, TableNode } from '@backlit/contract'

/**
 * A field is rendered for one of two targets: `display` (read-only, as in a
 * table cell) or `input` (a form control). Targets become the suffix on a
 * registry key, so a kind resolves to a distinct primitive per target.
 */
export type PrimitiveTarget = 'display' | 'input'

export type FieldPrimitiveProps<F extends Field = Field> = {
  field: F
  value: unknown
  /**
   * The block component rendering this primitive. Opaque on purpose: a primitive
   * may compare it by identity to adapt (`parent === SomeBlock`), but it is not
   * meant to reach into it.
   */
  parent: React.ElementType
}

/**
 * A protocol-aware renderer for a single field kind. Typed for its kind at
 * definition (`FieldPrimitive<EnumField>`), stored in the registry under a
 * kind+target key, and resolved by `field.kind` at render.
 */
export type FieldPrimitive<F extends Field = Field> = React.ComponentType<FieldPrimitiveProps<F>>

/**
 * A partial map keyed by `${kind}${Target}` — `textDisplay`, `textInput`,
 * `enumDisplay`, and so on — each entry typed for its kind. Partial so a host
 * override names only the keys it replaces; the built-in defaults fill the rest.
 *
 * `fallback` is the escape hatch: the primitive used when a field's kind has no
 * entry, so an unmapped kind still renders. It travels with the registry, which
 * lets a host replace the fallback like any other primitive.
 */
export type FieldPrimitiveRegistry = Partial<
  {
    [Kind in Field['kind'] as `${Kind}${Capitalize<PrimitiveTarget>}`]: FieldPrimitive<
      Extract<Field, { kind: Kind }>
    >
  } & { fallback: FieldPrimitive }
>

/** The nodes that have a block renderer. Grows with the node vocabulary. */
export type BlockNode = TableNode

export type BlockComponent<Node extends BlockNode = BlockNode> = React.ComponentType<{ node: Node }>

/**
 * A partial map of node kind to block. `fallback` is the block rendered when a
 * node's kind has no entry — it warns once and renders nothing, the block-tier
 * mirror of the primitive registry's `fallback`.
 */
export type BlockRegistry = Partial<
  {
    [Kind in BlockNode['kind']]: BlockComponent<Extract<BlockNode, { kind: Kind }>>
  } & { fallback: BlockComponent }
>

/**
 * Everything a renderer resolves at runtime: a primitive per field kind+target,
 * and a block per node kind. Built-in defaults are layered under a host's
 * overrides by the provider.
 */
export type BacklitRegistry = {
  primitives: FieldPrimitiveRegistry
  blocks: BlockRegistry
}

/** The row shape a table's data model works over. */
export type RowData = Record<string, unknown>

export type TableBlockProps = {
  node: TableNode
}

export type FieldCellProps = {
  field: Field
  value: unknown
}

export type BacklitNodeProps = {
  node: BlockNode
}

export type BacklitProviderProps = {
  primitives?: FieldPrimitiveRegistry
  blocks?: BlockRegistry
  children: React.ReactNode
}
