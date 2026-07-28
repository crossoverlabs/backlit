/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type {
  Block,
  Field,
  Manifest,
  SectionNode,
  StatWidget,
  TableNode,
  ViewNode,
  WidgetGroupNode,
  ZoneNode,
} from '@backlit/contract'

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

/**
 * The nodes that have a block renderer. Derived from the contract's `Blocks`
 * registry, so a host that merges a kind into it gets an entry in `BlockRegistry`
 * and a `BacklitNode` that dispatches to it, without editing this type.
 *
 * The boundary is unioned in rather than coming from the registry, because a
 * zone is not a block ([[0055]]) and is deliberately absent from `Blocks`
 * ([[0061]]) — but it does arrive in a content slot, so dispatch must know it.
 */
export type BlockNode = Block | ZoneNode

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

/** A registry-resolvable icon: a component taking an optional `className`. */
export type IconComponent = React.ComponentType<{ className?: string }>

/**
 * A map of icon token to component ([[0052]]). A navigation entry names its icon
 * by token; the renderer resolves it here. A host merges its own tokens over the
 * built-in defaults; an unknown token resolves to nothing and renders no icon,
 * the nav-tier echo of the primitive and block fallbacks.
 */
export type IconRegistry = Record<string, IconComponent>

/**
 * The one Backlit context: the transport a hook or data block fetches through,
 * and the registries a renderer resolves against — a primitive per field
 * kind+target, a block per node kind, an icon per navigation token. There is no
 * partial form; every consumer reads this same shape. Built-in defaults are
 * layered under a host's overrides by the provider.
 */
export type BacklitContextValue = {
  client: BacklitClient
  primitives: FieldPrimitiveRegistry
  blocks: BlockRegistry
  icons: IconRegistry
}

/** The row shape a table's data model works over. */
export type RowData = Record<string, unknown>

export type TableBlockProps = {
  node: TableNode
}

export type SectionBlockProps = {
  node: SectionNode
}

export type WidgetGroupBlockProps = {
  node: WidgetGroupNode
}

export type StatBlockProps = {
  node: StatWidget
}

export type ZoneBlockProps = {
  node: ZoneNode
}

/**
 * What addresses one zone: the triple a zone node carries ([[0061]]). A control
 * inside a zone has the whole node and passes it; a host refreshing a zone by
 * name has only these three, so the narrower shape is what the refresh seam
 * takes.
 */
export type ZoneIdentity = Pick<ZoneNode, 'resource' | 'view' | 'id'>

export type SparklineProps = {
  values: number[]
}

export type FieldCellProps = {
  field: Field
  value: unknown
}

export type BacklitNodeProps = {
  node: BlockNode
}

export type BacklitProviderProps = {
  client: BacklitClient
  primitives?: FieldPrimitiveRegistry
  blocks?: BlockRegistry
  icons?: IconRegistry
  children: React.ReactNode
}

/**
 * How the client reaches the Backlit host. `baseUrl` is where the app's routes
 * are mounted; the client builds its request URLs under it.
 */
export type BacklitClientConfig = {
  baseUrl: string
}

/**
 * The transport between the frontend and the Backlit host. It fetches the wire
 * payloads — the manifest, a view node, one zone of a view — and nothing more;
 * caching, refresh and rendering sit above it. A missing view or zone is a
 * not-found (`null`), distinct from a failed request, which throws.
 */
export interface BacklitClient {
  getManifest(): Promise<Manifest>
  getView(resource: string, view: string): Promise<ViewNode | null>
  /**
   * Fetches one zone of a view. The address is the view's — a partial is marked
   * by a header, not a distinct URL, so the address stays equal to the page's
   * canonical state ([[0023]]).
   */
  getZone(resource: string, view: string, zoneId: string): Promise<ZoneNode | null>
}

/**
 * What `BacklitApp` takes: where the host is mounted (`baseUrl`), optional
 * registry overrides, and the host's app as children — its router mounted inside.
 * The Query client, the transport and the registries are owned internally; the
 * router and shell are the host's ([[0044]]).
 */
export type BacklitAppProps = {
  baseUrl: string
  primitives?: FieldPrimitiveRegistry
  blocks?: BlockRegistry
  icons?: IconRegistry
  children: React.ReactNode
}

/**
 * What `BacklitNavigation` takes: which area's menu to render. Areas are the
 * app's own names, so a host that has only ever declared one gets it by
 * default and never says which.
 */
export type BacklitNavigationProps = {
  menu?: string
}
