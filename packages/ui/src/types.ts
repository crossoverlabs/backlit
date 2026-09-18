/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Prettify } from '@poppinss/types'
import type { IconComponent, IconRegistry } from '@backlit/shadcn-design-system'
import type {
  Block,
  Chart,
  ErrorResponse,
  Field,
  FieldRole,
  Filter,
  FiltersNode,
  GetFieldKindsForRole,
  LookupNode,
  Manifest,
  RedirectResponse,
  Response,
  SearchParams,
  SuccessResponse,
  TargetMode,
  Tone,
  ViewNode,
  ZoneNode,
} from '@backlit/contract'

/** What every value primitive receives: the field and its remapped value. */
export type FieldPrimitiveProps<F extends Field = Field> = {
  /** The field being rendered, carrying its kind and everything that kind defines. */
  field: F
  /** The complete value prepared for this role by the server remapper. */
  value: unknown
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
 * A selected option: the `{ value, label }` pair a looked-up input opens
 * from and trades in ([[0099]]) — the value is what submits, the label is
 * what the closed control shows. The same split a native select's option has
 * always carried.
 */
export type SelectedOption = {
  value: unknown
  label: string
}

/**
 * What every field control receives: the field, and the payload path it
 * writes to. There is no `value` — controls are uncontrolled, seeded by the
 * form's initial values and owned by the DOM after that, with the form's state
 * wiring reached through context rather than props.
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
  /**
   * Whether the control is disabled: the result of the field's enable
   * condition ([[0152]]), or of a disabled parent. The control passes it to
   * react-hook-form, which disables the element, keeps the value in the store
   * and leaves it out of the payload. It is always given, so a control
   * forwards it and never decides a default of its own.
   */
  disabled: boolean
}

/**
 * A component that edits one value of one field kind. It is written for a
 * specific kind (`FieldInputComponent<EnumField>`), registered under that kind,
 * and picked at render time by looking at `field.kind`.
 */
export type FieldInputComponent<F extends Field = Field> = React.ComponentType<FieldInputProps<F>>

/**
 * The open registry of roles that render an input control. Roles not listed
 * here render a remapped value. An extension adds a new editable role by
 * merging its name into this interface.
 *
 * @example
 * ```ts
 * declare module '@backlit/ui/types' {
 *   interface FieldInputRoleRegistry {
 *     quickInput: true
 *   }
 * }
 * ```
 */
export interface FieldInputRoleRegistry {
  input: true
}

/**
 * Gets the component contract for one role and field-kind combination.
 *
 * @example
 * ```ts
 * type DisplayTextPrimitive = GetFieldPrimitiveFor<'display', 'text'>
 * // FieldPrimitiveComponent<TextField>
 *
 * type InputTextPrimitive = GetFieldPrimitiveFor<'input', 'text'>
 * // FieldInputComponent<TextField>
 * ```
 */
export type GetFieldPrimitiveFor<Role extends FieldRole, Kind extends GetFieldKindsForRole<Role>> =
  Role extends Extract<keyof FieldInputRoleRegistry, FieldRole>
    ? FieldInputComponent<Extract<Field, { kind: Kind }>>
    : FieldPrimitiveComponent<Extract<Field, { kind: Kind }>>

/**
 * Creates the complete primitive map for one field role. Each key joins the
 * field kind and role, such as `textDisplay`, `textInput`, or `textSummary`.
 *
 * @example
 * ```ts
 * const summaryPrimitives = {
 *   textSummary: TextSummary,
 * } satisfies FieldRolePrimitiveMap<'summary'>
 * ```
 */
export type FieldRolePrimitiveMap<Role extends FieldRole> = Prettify<{
  [Kind in GetFieldKindsForRole<Role> as `${Kind}${Capitalize<Role>}`]: GetFieldPrimitiveFor<
    Role,
    Kind
  >
}>

/** Turns the union of registered role maps into one primitive registry. */
type MergeFieldRolePrimitiveMaps<Maps> = (
  Maps extends unknown ? (map: Maps) => void : never
) extends (map: infer Merged) => void
  ? Merged
  : never

/**
 * What every filter control receives: the filter, its current value in raw
 * URL form, and the change report. The value is one string, or a set of
 * strings for a control that edits many. An empty string and an empty set
 * both mean the filter holds nothing.
 *
 * `onCommit` reaches only controls whose value is typed rather than clicked
 * — the text filter's blur and Enter. A control that changes by one click
 * reports a final value on every change.
 */
export type FilterControlProps<F extends Filter = Filter> = {
  filter: F
  value: string | string[]
  onValueChange: (next: string | string[]) => void
  onCommit?: () => void
}

/**
 * A component that edits one filter kind. It is written for a specific kind
 * (`FilterControlComponent<SelectFilter>`), registered under `<kind>Filter`,
 * and picked at render time by looking at `filter.kind`.
 */
export type FilterControlComponent<F extends Filter = Filter> = React.ComponentType<
  FilterControlProps<F>
>

/**
 * Every field primitive the app can use, keyed by field kind and role —
 * `textDisplay`, `textInput`, `textSummary` and so on. Each entry is typed for
 * the kind and role its key names. Roles not listed in
 * `FieldInputRoleRegistry` receive a remapped value; listed roles receive a
 * form path.
 *
 * Filter controls sit in the same map under `<kind>Filter` — `textFilter`,
 * `selectFilter` and so on — one component per filter kind, replaced and
 * extended the same way as the field entries.
 *
 * Every key is optional so an application can supply only the ones it wants to
 * change; the built-in components fill in the rest.
 *
 * `fallbackDisplay` renders any field whose kind has no display entry, so an
 * unrecognised kind still shows something instead of breaking the page.
 * `fallbackInput` is its input-role twin — the two cannot be one component
 * because their props differ. Both sit in the map like the others, so they can
 * be replaced the same way.
 */
export type FieldPrimitiveRegistry = Partial<
  Prettify<
    MergeFieldRolePrimitiveMaps<
      {
        [Role in FieldRole]: FieldRolePrimitiveMap<Role>
      }[FieldRole]
    > & {
      [Kind in Filter['kind'] as `${Kind}Filter`]: FilterControlComponent<
        Extract<Filter, { kind: Kind }>
      >
    } & {
      fallbackDisplay: FieldPrimitiveComponent
      fallbackInput: FieldInputComponent
      fallbackFilter: FilterControlComponent
    }
  >
>

/**
 * Every node that can appear in a view's content and be rendered by looking up
 * its kind. It comes from the contract's `Blocks`, so an application that adds a
 * kind there can register a component for it without changing this type.
 *
 * `ZoneNode` is added separately because it is not one of the `Blocks`, but it
 * does arrive in a view's content, so rendering has to handle it. `FiltersNode`
 * is added for the same reason one level down: it arrives only in the `filters`
 * slot of a panel or a section, never in content, and rendering has to handle
 * it there.
 */
export type BlockNode = Block | ZoneNode | FiltersNode

/** A component that renders one node. Written for a specific node kind. */
export type BlockComponent<Node extends BlockNode = BlockNode> = React.ComponentType<{ node: Node }>

/**
 * Node renderers keyed by node kind, plus Markdown display and preview. Every key is
 * optional so an application supplies only what it replaces.
 *
 * `fallback` renders any node whose kind has no entry. It warns once in
 * development and draws nothing, so an unknown kind leaves a gap rather than
 * taking the page down.
 */
export type BlockRegistry = Partial<
  {
    [Kind in BlockNode['kind']]: BlockComponent<Extract<BlockNode, { kind: Kind }>>
  } & {
    'fallback': BlockComponent
    'markdown': MarkdownComponent
    'markdown-preview': MarkdownPreviewComponent
  }
>

/**
 * A component that draws one chart kind inside a widget ([[0172]]). It
 * receives the chart node and nothing else: a chart's colours come from the
 * theme's chart tokens in CSS, never from a tone ([[0173]]).
 */
export type ChartComponent<Node extends Chart = Chart> = React.ComponentType<{ node: Node }>

/**
 * Every chart renderer the app can use, keyed by chart kind, with every key
 * optional so an application supplies only what it replaces.
 *
 * `fallback` draws in the place of any chart whose kind has no entry. It
 * names the kind and warns once in development ([[0031]]), so a missing
 * client half leaves a labelled gap rather than taking the widget down.
 */
export type ChartRegistry = Partial<
  {
    [Kind in Chart['kind']]: ChartComponent<Extract<Chart, { kind: Kind }>>
  } & { fallback: ChartComponent }
>

/**
 * Every icon the app can use, keyed by the name that refers to it — the name a
 * navigation entry carries, and the name a component of the design system
 * draws itself with.
 *
 * The registry belongs to the design system, because both packages read from
 * it and the design system knows nothing of this one ([[0048]]). It is named
 * again here so a host has one import for what it passes in.
 */
export type { IconComponent, IconRegistry }

/**
 * A component that renders a link to one view. It receives which view to link
 * to — a resource and a view name — and decides for itself what URL that is.
 *
 * This is the only thing Backlit needs from a router, and the host supplies
 * it. Because the URL is built here, Backlit never constructs or reads a
 * path, and the host is free to mount it under any URL scheme it likes. A
 * host with no router can return a plain anchor.
 *
 * The five fields above name the view. Every other prop the host receives
 * belongs on the anchor it draws, and the host puts it there ([[0179]]).
 * `href` is not one of them: the host builds the address from the view, and
 * the renderer never has one to give ([[0065]]).
 * A control often draws the link in its own place — a sidebar row, a button,
 * a menu item — and gives that element what the control needs to work: the
 * class name and the children, and also a ref, the handlers, the role and the
 * data attributes. A host that keeps only the fields it knows draws the right
 * address with none of the behaviour, and a menu item that cannot close is
 * worse than a button that could not be opened in a new tab.
 */
export type LinkComponent = React.ComponentType<
  {
    resource: string
    view: string
    /**
     * The args the view is addressed with, in declared order — the address
     * tail ([[0094]], [[0098]]). A relation renders through here, each link's
     * args read off its related record.
     */
    args?: string[]
    mode?: TargetMode
    /**
     * The state the view opens with ([[0169]]): the same object the search
     * params adapter reads and writes. The host gives it to its router as the
     * search object. Absent, the view opens with an empty state.
     */
    search?: SearchParams
  } & Omit<React.ComponentPropsWithRef<'a'>, 'href'>
>

/**
 * Goes to a view through an interaction that cannot render the host's link —
 * an action redirect after submission ([[0092]]), or an activated table row.
 *
 * It is [[0065]]'s host boundary without anchor markup. The application builds
 * the URL, and Backlit reads no path. A visible link remains the first choice
 * wherever valid link markup can be rendered.
 *
 * It is required for the same reason the link is. There is no sensible guess,
 * and no real application goes without: a create that cannot land on what it
 * created, or a record row that cannot open its target, is unfinished.
 */
export type NavigateFunction = (target: {
  resource: string
  view: string
  args?: string[]
  /**
   * The surface the target opens in; absent reads as `page`. The host
   * implements the dialog surfaces with its own router — a masked
   * navigation that stays on the current location, carrying the target in
   * history state — and renders `BacklitViewDialog` from that state.
   */
  mode?: TargetMode
  /** The state the view opens with ([[0169]]), as on the link component. */
  search?: SearchParams
}) => void

/**
 * A view opened over the current page rather than in place of it: the
 * address plus the surface it renders into. The host carries it in its
 * router's history state and hands it to `BacklitViewDialog`.
 */
export type DialogRequest = {
  resource: string
  view: string
  args?: string[]
  mode: 'modal' | 'drawer'
  /**
   * The dialog's own search state ([[0169]]): seeded from the link that
   * opened it, and rewritten by the controls inside it through the search
   * params adapter. The host mirrors it on the mask for the address bar.
   */
  search?: SearchParams
}

/** Options riding one client request: the surface it renders into. */
export type RequestOptions = { mode?: TargetMode }

/*
 * The search state's shape lives in the contract — both sides hold it — and
 * is re-exported here so a host imports one package for the adapter and its
 * record type.
 */
export type { SearchParams, SearchValues } from '@backlit/contract'

/**
 * How Backlit reads and writes the page's search state. The URL is the single
 * store for filter state, and the host owns the URL, so the host supplies
 * both directions — the third router seam, beside the link and the navigate
 * function.
 *
 * `useRead` is a React hook: it returns the current state and re-renders its
 * caller on every change — a control writing, the back button, the host's
 * own navigation. A router host hands over the reactivity it already has,
 * `useRouterState` on TanStack, and wires no events. Because it is a hook,
 * the host must keep the adapter object stable across renders.
 *
 * `write` replaces the state whole: the caller computes the next full
 * record, so the adapter never merges. The write must not reload the page.
 *
 * Both take the dialog the reader or writer renders in, as its position in
 * the host's dialog stack, or `undefined` for the page ([[0169]]). A page
 * reads and writes the page's location. A dialog is a masked navigation in
 * a router host: the page's location stays real underneath, and the host
 * keeps each open dialog as one entry in history state. The adapter reads
 * and writes that entry's `search`, so every dialog has its own search
 * state through the same seam, and the page underneath keeps its own.
 */
export type SearchParamsAdapter = {
  useRead(dialog: number | undefined): SearchParams
  write(next: SearchParams, dialog: number | undefined): void
}

/**
 * One rendered state control, as its node member carries it: the keyword it
 * writes under, the zone whose scope it writes to — absent for the view
 * scope — and its atom's result flags ([[0126]]). The node members carry
 * more; a control passes its member whole and the extra fields ride along.
 */
export type StateControl = {
  keyword: string
  zone?: string
  definesResult: boolean
  dependsOnResult: boolean
}

/**
 * One applied sort read off the URL ([[0125]]): a column and its
 * direction. A list of these is in priority order.
 */
export type AppliedSort = {
  column: string
  direction: 'asc' | 'desc'
}

/**
 * Funnels every state write into one final state for the host adapter. It
 * holds no state of its own — the URL stays the only store — and no control
 * writes to the adapter directly: the provider captures the adapter's write
 * half in here, so this is the only door.
 *
 * Every rendered state control registers itself — that is how the
 * synchronizer learns who declares the result and who depends on it. A
 * write from a control that defines the result removes the state of every
 * registered control that depends on it in the affected boundary, folded
 * into the same write, so the change and the reset land in one history
 * entry ([[0126]]).
 */
export interface SearchParamsSynchronizerContract {
  /** Adds one control to the registry. Returns the removal. */
  register(control: StateControl): () => void
  /**
   * Proxies the next state to the host for the writer's dialog, or for the
   * page, with the dependent resets folded in.
   */
  write(writer: StateControl, next: SearchParams, dialog: number | undefined): void
}

/**
 * The client half of an extension: what it draws, and what it calls itself.
 *
 * It is a plain object rather than something to run, because everything it adds
 * goes into a map that is already typed for it. A field kind added to the
 * contract makes `calendarDateDisplay` a valid key here. A summary role that
 * supports text makes `textSummary` valid in the same map.
 *
 * The name has to be the one the server half returns. It is how the two sides
 * are matched, and a mismatch reads as each side missing an extension the other
 * has. The version is optional, and is reported next to the server's when the
 * two differ.
 *
 * Every registry is optional and partial, the same as a host's own, so
 * an extension names only what it draws.
 */
export type BacklitClientExtension = {
  name: string
  version?: string
  primitives?: FieldPrimitiveRegistry
  blocks?: BlockRegistry
  charts?: ChartRegistry
  icons?: IconRegistry
}

/**
 * The component that draws a stored Markdown value ([[0165]]): the display
 * of a `markdown` text field. The built-in one draws with Streamdown and
 * renders no raw HTML. A host replaces it to bring its own pipeline, with
 * its own components, and owns the sanitization from then on.
 */
export type MarkdownComponent = React.ComponentType<{
  /** The Markdown source. */
  source: string
}>

/**
 * The component that draws the preview beside the markdown editor ([[0171]]).
 * It receives the source the textarea holds right now and redraws on every
 * change. It renders inside the form, so a host's preview can read the other
 * fields through `useFormValues` and draw the chrome around the source, such
 * as the subject and the template of an email. When no host and no extension
 * sets `blocks['markdown-preview']`, the preview uses `blocks.markdown`.
 */
export type MarkdownPreviewComponent = React.ComponentType<{
  /** The Markdown source, as the editor holds it right now. */
  source: string
}>

/**
 * The address of one view: the resource, the name of the view, and the args
 * the view was addressed with, in declared order. A view without params has
 * an empty list.
 */
export type ViewAddress = {
  resource: string
  view: string
  args: string[]
}

/**
 * Everything the renderer needs, shared through one React context: the client it
 * fetches through, the link it navigates with, the components it renders fields,
 * nodes and icons with, and the extensions those came from.
 *
 * Every field is required. The provider fills each one, layering a
 * host's overrides on top of the built-in defaults, so a component
 * reading this never has to handle a missing entry.
 */
/**
 * One condition on the banner ([[0108]]): keyed state, not a queue. A repeated
 * report under one key replaces the entry, and the source that reported it
 * clears it when the condition ends.
 */
export type BannerEntry = {
  key: string
  tone: Extract<Tone, 'danger' | 'warning'>
  text: string
}

/**
 * The banner store ([[0108]]): the ambient conditions the shell's banner
 * renders. `report` adds or replaces one entry by its key, `clear` removes
 * one. The API is open — host and extension code report and clear entries
 * with their own keys, next to the built-in sources.
 */
export interface BannerStoreContract {
  report(entry: BannerEntry): void
  clear(key: string): void
  /** The current entries, a stable reference until the next change. */
  list(): BannerEntry[]
  /** Notifies on every change. Returns the unsubscribe. */
  subscribe(listener: () => void): () => void
}

export type BacklitContextValue = {
  /** Fetches the manifest, views and zones. */
  client: BacklitClientContract
  /** The current user's locale. An absent value uses the JavaScript runtime locale. */
  locale: string | undefined
  /**
   * The IANA zone that `datetime` values show and edit in ([[0158]]). An
   * absent value uses the browser zone. A field with its own `timeZone`
   * ignores this one.
   */
  timeZone: string | undefined
  /** The ambient conditions the shell's banner renders ([[0108]]). */
  banner: BannerStoreContract
  /** Renders a link to a view. Supplied by the host. */
  link: LinkComponent
  /** Goes to a target when Backlit cannot render the host's link. Supplied by the host. */
  navigate: NavigateFunction
  /**
   * Reads the page's search state — the read half of the host's adapter.
   * The write half is captured inside the synchronizer, so no reader of
   * this context can write directly.
   */
  searchParams: Pick<SearchParamsAdapter, 'useRead'>
  /** The one door for state writes, with the dependent resets folded in ([[0126]]). */
  synchronizer: SearchParamsSynchronizerContract
  /**
   * The extensions installed on this client, in the order they were given.
   *
   * Their components are already merged into the registries below, so nothing
   * renders from this. It is kept because it is the only record of where those
   * components came from, which is what lets a kind nothing can draw say which
   * extensions were present when it could not be drawn.
   */
  extensions: BacklitClientExtension[]
  /** The component to render each field role and kind with. */
  primitives: FieldPrimitiveRegistry
  /** The components for node kinds, Markdown display, and editor preview. */
  blocks: BlockRegistry
  /** The component to draw each chart kind with, inside a widget ([[0172]]). */
  charts: ChartRegistry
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
 * The fetch client the web renderer speaks to the host's API through: the
 * manifest, views, zones, and actions. It does nothing else — caching,
 * refreshing and rendering all happen above it.
 *
 * A JSON body with a valid `kind` is a protocol response, and it is returned
 * as a value whatever the HTTP status ([[0107]]) — a missing address is an
 * error response, not a special return. Every other result throws
 * `E_REQUEST_FAILED`: a network failure, a proxy's HTML page, a host crash
 * without a body.
 *
 * This is an interface rather than a class so a host can supply its own: a
 * different authentication scheme, a stub in tests, or a client that is not
 * `fetch`. `createClient` is the built-in implementation.
 */
export interface BacklitClientContract {
  /** Fetches the manifest the client boots from. */
  getManifest(): Promise<Manifest>
  /**
   * Fetches one whole view, addressed by its args in declared order
   * ([[0094]], [[0098]]). The response is a success response that contains
   * the view node ([[0100]]), a redirect response, or an error response —
   * a missing address is `E_VIEW_NOT_FOUND` or `E_RESOURCE_NOT_FOUND` with
   * status `404` ([[0107]]).
   */
  getView(
    resource: string,
    view: string,
    args?: string[],
    search?: SearchParams,
    options?: RequestOptions
  ): Promise<(SuccessResponse & { node: ViewNode }) | RedirectResponse | ErrorResponse>
  /**
   * Fetches one zone of a view. The response is a success response that
   * contains the zone node ([[0100]]), a redirect response — the partial runs
   * the view resolver, so the zone answers what the view would — or an error
   * response ([[0107]]).
   *
   * It requests the view's own address and marks the request as being for a
   * single zone with a header, so the URL always stays the address of the
   * whole page.
   */
  getZone(
    resource: string,
    view: string,
    zone: string,
    args?: string[],
    search?: SearchParams,
    options?: RequestOptions
  ): Promise<(SuccessResponse & { node: ZoneNode }) | RedirectResponse | ErrorResponse>
  /**
   * Submits a payload to one action, addressed by its args in declared
   * order. The form node carries the target and this builds the URL from it
   * ([[0004]]), the same as every other method here.
   *
   * A validation error comes back as a response rather than a throw, and a
   * form can show it. A request that never reached
   * the action — an unknown resource, an unexpected throw in the handler —
   * throws, because there is nothing to put next to a field.
   */
  runAction(
    resource: string,
    action: string,
    payload: unknown,
    args?: string[],
    options?: RequestOptions
  ): Promise<Response>
  /**
   * Fetches one lookup response for a search query and the args for the
   * lookup's params ([[0099]], [[0154]]). The response is a success response
   * that contains the lookup node ([[0100]]), or an error response — a
   * missing lookup, or one addressed at the wrong arity, is
   * `E_LOOKUP_NOT_FOUND` with status `404` ([[0107]]). The args are the
   * address tail and the search query is in the query string. An empty
   * search query is valid: a picker opened before the user enters text, or a
   * closed list.
   */
  getLookup(
    resource: string,
    lookup: string,
    searchQuery: string,
    args?: string[],
    options?: RequestOptions
  ): Promise<(SuccessResponse & { node: LookupNode }) | ErrorResponse>
}
