/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Block, Field, Manifest, ViewNode, ZoneNode } from '@backlit/contract'

/**
 * Which of the two ways a field can be shown. `display` is read-only, as in a
 * table cell; `input` is an editable form control. The target is part of the key
 * a field's renderer is looked up under, so one field kind can have a different
 * component for each.
 */
export type PrimitiveTarget = 'display' | 'input'

/** What every field renderer receives: the field, its value, and what is rendering it. */
export type FieldPrimitiveProps<F extends Field = Field> = {
  /** The field being rendered, carrying its kind and everything that kind defines. */
  field: F
  /** The value to render, untyped because what a field holds depends on its kind. */
  value: unknown
  /**
   * The component this field is being rendered inside. It is passed as an opaque
   * reference: comparing it (`parent === TableBlock`) to render differently in
   * one place is expected, reading properties off it is not.
   */
  parent: React.ElementType
}

/**
 * A component that renders one value of one field kind. It is written for a
 * specific kind (`FieldPrimitiveComponent<EnumField>`), registered under that
 * kind, and picked at render time by looking at `field.kind`.
 */
export type FieldPrimitiveComponent<F extends Field = Field> = React.ComponentType<
  FieldPrimitiveProps<F>
>

/**
 * Every field renderer the app can use, keyed by field kind and target —
 * `textDisplay`, `textInput`, `enumDisplay` and so on. Each entry is typed for
 * the kind its key names.
 *
 * Every key is optional so an application can supply only the ones it wants to
 * change; the built-in components fill in the rest.
 *
 * `fallback` renders any field whose kind has no entry, so an unrecognised kind
 * still shows something instead of breaking the page. It sits in the map like
 * the others, so it can be replaced the same way.
 */
export type FieldPrimitiveRegistry = Partial<
  {
    [Kind in Field['kind'] as `${Kind}${Capitalize<PrimitiveTarget>}`]: FieldPrimitiveComponent<
      Extract<Field, { kind: Kind }>
    >
  } & { fallback: FieldPrimitiveComponent }
>

/**
 * Every node that can appear in a view's content and be rendered by looking up
 * its kind. It comes from the contract's `Blocks`, so an application that adds a
 * kind there can register a component for it without changing this type.
 *
 * `ZoneNode` is added separately because it is not one of the `Blocks`, but it
 * does arrive in a view's content, so rendering has to handle it.
 */
export type BlockNode = Block | ZoneNode

/** A component that renders one node. Written for a specific node kind. */
export type BlockComponent<Node extends BlockNode = BlockNode> = React.ComponentType<{ node: Node }>

/**
 * Every node renderer the app can use, keyed by node kind, with every key
 * optional so an application supplies only what it replaces.
 *
 * `fallback` renders any node whose kind has no entry. It warns once in
 * development and draws nothing, so an unknown kind leaves a gap rather than
 * taking the page down.
 */
export type BlockRegistry = Partial<
  {
    [Kind in BlockNode['kind']]: BlockComponent<Extract<BlockNode, { kind: Kind }>>
  } & { fallback: BlockComponent }
>

/** A component that draws one icon, taking an optional class name. */
export type IconComponent = React.ComponentType<{ className?: string }>

/**
 * Every icon the app can use, keyed by the name a menu entry refers to it by. A
 * menu entry names an icon as a string rather than shipping a component, and
 * this is where that string is resolved. A name with no entry draws no icon.
 */
export type IconRegistry = Record<string, IconComponent>

/**
 * A component that renders a link to one view. It receives which view to link
 * to — a resource and a view name — and decides for itself what URL that is.
 *
 * This is the only thing Backlit needs from a router, and the application
 * supplies it. Because the URL is built here, Backlit never constructs or reads
 * a path, and the application is free to mount it under any URL scheme it likes.
 * An application with no router can return a plain anchor.
 *
 * `children` and `className` are passed through because the link is rendered
 * inside the design system's menu button, which supplies both.
 */
export type LinkComponent = React.ComponentType<{
  resource: string
  view: string
  children?: React.ReactNode
  className?: string
}>

/**
 * The client half of an extension: what it draws, and what it calls itself.
 *
 * It is a plain object rather than something to run, because everything it adds
 * goes into a map that is already typed for it. A field kind added to the
 * contract makes `calendarDateDisplay` a valid key here on its own, so listing
 * it is checked without any step in between.
 *
 * The name has to be the one the server half returns. It is how the two sides
 * are matched, and a mismatch reads as each side missing an extension the other
 * has. The version is optional, and is reported next to the server's when the
 * two differ.
 *
 * Every registry is optional and partial, the same as an application's own, so
 * an extension names only what it draws.
 */
export type BacklitClientExtension = {
  name: string
  version?: string
  primitives?: FieldPrimitiveRegistry
  blocks?: BlockRegistry
  icons?: IconRegistry
}

/**
 * Everything the renderer needs, shared through one React context: the client it
 * fetches through, the link it navigates with, the components it renders fields,
 * nodes and icons with, and the extensions those came from.
 *
 * Every field is required. The provider fills each one, layering an
 * application's overrides on top of the built-in defaults, so a component
 * reading this never has to handle a missing entry.
 */
export type BacklitContextValue = {
  /** Fetches the manifest, views and zones. */
  client: BacklitClientContract
  /** Renders a link to a view. Supplied by the application. */
  link: LinkComponent
  /**
   * The extensions installed on this client, in the order they were given.
   *
   * Their components are already merged into the registries below, so nothing
   * renders from this. It is kept because it is the only record of where those
   * components came from, which is what lets a kind nothing can draw say which
   * extensions were present when it could not be drawn.
   */
  extensions: BacklitClientExtension[]
  /** The component to render each field kind with. */
  primitives: FieldPrimitiveRegistry
  /** The component to render each node kind with. */
  blocks: BlockRegistry
  /** The component to draw each named icon with. */
  icons: IconRegistry
}

/** One row of a table's data. Keys are field names; what the values hold depends on each field's kind. */
export type TableRowData = Record<string, unknown>

/** Settings for the built-in client. */
export type BacklitClientConfig = {
  /** Where the backend is mounted. Every request URL is built under it. */
  baseUrl: string
}

/**
 * Fetches the three payloads the frontend needs. It does nothing else —
 * caching, refreshing and rendering all happen above it.
 *
 * A view or zone that does not exist comes back as `null`; a request that fails
 * throws. Those are different outcomes and callers treat them differently.
 *
 * This is an interface rather than a class so an application can supply its own:
 * a different authentication scheme, a stub in tests, or a transport that is not
 * `fetch`. `createClient` is the built-in implementation.
 */
export interface BacklitClientContract {
  /** Fetches the manifest the frontend boots from. */
  getManifest(): Promise<Manifest>
  /** Fetches one whole view. `null` when no such view exists. */
  getView(resource: string, view: string): Promise<ViewNode | null>
  /**
   * Fetches one zone of a view. `null` when the view holds no zone with that id.
   *
   * It requests the view's own URL and marks the request as being for a single
   * zone with a header, so the URL always stays the address of the whole page.
   */
  getZone(resource: string, view: string, zoneId: string): Promise<ZoneNode | null>
}
