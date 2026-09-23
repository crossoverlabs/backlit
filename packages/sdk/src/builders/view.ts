/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewBreadcrumb, ViewNode, ZoneNode } from '@backlit/contract'

import { warnOnDefect } from '../defect_reporters.ts'
import { readRecordValue, toActionNodes, toNodes, toZoneNode } from '../utils.ts'
import { RESOLVE, RESOLVE_FOR, TO_NODE, VALUE_FOR } from '../symbols.ts'
import type { RequestContext } from '../request_context.ts'
import type { VisitTarget } from './visit_target.ts'
import type {
  ExtractStateBindings,
  FieldBuilderContract,
  Linkable,
  Producer,
  RecordLike,
  ReportDefect,
  Resolvable,
  StateAtoms,
} from '../types.ts'

/**
 * The breadcrumb at the authoring layer ([[0184]]).
 *
 * The ancestors are visit controls, so `visitTo` builds them and each one gets
 * a label and an address.
 *
 * The fields draw the page's own record. They are optional: a view with no
 * record leaves them off, and the header names the page with the view's title
 * instead. There is no role selection — a crumb only ever displays, and a
 * status becomes a badge through the enum's own display variant.
 */
export type ViewBreadcrumbOptions<Row extends RecordLike> = {
  ancestors: VisitTarget<Linkable, never>[]
  fields?: FieldBuilderContract<string, unknown, Row>[]
}

/**
 * Builds the view node: the root of the tree a request returns. It carries the
 * page's title and description, and everything shown on the page sits in its
 * content.
 *
 * The view is the root scope, so the state atoms registered on it are the
 * page-level ones ([[0123]]): their values live at the view scope of each
 * keyword's group, and changing one requests the complete view.
 */
export class ViewBuilder<Atoms extends StateAtoms = {}> implements Resolvable<ViewNode> {
  /** The view's name, part of its address. */
  #name: string

  /** The title shown at the top of the page. */
  #title?: string

  /** Line shown under the title. */
  #description?: string

  /** Where the page sits, when the view says ([[0184]]). */
  #breadcrumb?: ViewBreadcrumbOptions<RecordLike>

  /** The record the breadcrumb's fields draw. */
  #breadcrumbData: RecordLike = {}

  /** The state atoms registered on this view, keyed by code-side handles. */
  #atoms: Atoms

  /** The minted bindings, one set per view, so every placement is one identity. */
  #bindings: ExtractStateBindings<Atoms> | undefined

  /** What the page shows, in the order it renders. */
  #content: Producer[] = []

  constructor(name: string, atoms?: Atoms) {
    this.#name = name
    this.#atoms = atoms ?? ({} as Atoms)
  }

  /**
   * The registered atoms as bindings, each under the view scope ([[0123]]).
   * Builders place a binding and `ctx.parse` reads the whole set. Only
   * registered handles compile, so a state the view never registered is a
   * type error, not a runtime one.
   */
  get state(): ExtractStateBindings<Atoms> {
    this.#bindings ??= Object.fromEntries(
      Object.entries(this.#atoms).map(([key, atom]) => [key, { atom, zone: undefined }])
    ) as ExtractStateBindings<Atoms>

    return this.#bindings
  }

  /**
   * Sets the title shown at the top of the page.
   */
  setTitle(title: string) {
    this.#title = title
    return this
  }

  /**
   * Sets the line shown under the title.
   */
  setDescription(description: string) {
    this.#description = description
    return this
  }

  /**
   * Sets where the page sits ([[0184]]).
   *
   * ```ts
   * view.setBreadcrumb(order, {
   *   ancestors: [visitTo(orderList, [], { text: 'Orders' })],
   *   fields: [fields.text('number'), fields.enum('status', STATUSES, { displayVariant: 'badge' })],
   * })
   * ```
   *
   * The record comes first so its shape reaches every callback a field accepts
   * ([[0127]]), the way a datalist binds its record. A view with no record
   * passes an empty one and gives ancestors alone.
   *
   * The header draws the ancestors, and then the record's fields when there are
   * fields and the view's title when there are none.
   */
  setBreadcrumb<Row extends RecordLike>(data: Row, breadcrumb: ViewBreadcrumbOptions<Row>) {
    this.#breadcrumbData = data
    this.#breadcrumb = breadcrumb as ViewBreadcrumbOptions<RecordLike>
    return this
  }

  /**
   * Sets what the page shows, in the order given. This replaces the content, so
   * calling it twice keeps only the second list.
   */
  setContent(nodes: Producer[]) {
    this.#content = nodes
    return this
  }

  /**
   * Builds the view node. The title and description are left off the node
   * entirely when they were never set.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<ViewNode> {
    const breadcrumb = this.#breadcrumbNode(ctx)

    return {
      kind: 'view',
      resource: ctx.resource,
      name: this.#name,
      ...(ctx.args.length > 0 && { args: ctx.args }),
      ...(this.#title !== undefined && { title: this.#title }),
      ...(this.#description !== undefined && { description: this.#description }),
      ...(breadcrumb !== undefined && { breadcrumb }),
      slots: {
        content: await toNodes(this.#content, ctx),
      },
    } satisfies ViewNode
  }

  /**
   * Builds the breadcrumb node ([[0184]]).
   *
   * The ancestors resolve the way a block's action bar resolves its visits, so
   * a crumb with neither text nor icon is reported and left out rather than
   * drawn blank.
   *
   * Each field of the record produces its own value through `VALUE_FOR`
   * ([[0131]]), the way a datalist's does. A value that cannot be built is
   * reported and left out; the crumb keeps its other fields rather than the
   * page losing its header.
   */
  #breadcrumbNode(ctx: RequestContext): ViewBreadcrumb | undefined {
    if (this.#breadcrumb === undefined) {
      return undefined
    }

    const ancestors = toActionNodes(this.#breadcrumb.ancestors, ctx)
    const selected = this.#breadcrumb.fields
    if (selected === undefined || selected.length === 0) {
      return { ancestors }
    }

    const record = this.#breadcrumbData
    const data: Record<string, unknown> = {}
    const fields = selected.map((builder) => {
      const node = builder[TO_NODE](ctx)

      const report: ReportDefect = (reason) => {
        warnOnDefect({
          field: node.name,
          kind: node.kind,
          value: readRecordValue(record, node.name),
          reason,
        })
        return undefined
      }

      const value = builder[VALUE_FOR](record as never, node, report, undefined as never)
      if (value !== undefined) {
        data[node.name] = value
      }

      return node
    })

    return { ancestors, record: { fields, data } }
  }

  /**
   * Finds one zone somewhere in the page's content and returns it. The view node
   * itself is never built on this path.
   */
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zone: string
  ): Promise<ZoneNode | undefined> {
    return toZoneNode(this.#content, ctx, zone)
  }
}

/**
 * Defines a view from its name, with the state atoms registered on it when
 * there are any.
 */
export function view<Atoms extends StateAtoms = {}>(name: string, atoms?: Atoms) {
  return new ViewBuilder<Atoms>(name, atoms)
}
