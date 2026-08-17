/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LinkTarget as LinkTargetNode, LinkTargetValue, TargetMode } from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import type { GetArgsFor, Linkable, Nodeable, ReportDefect } from '../types.ts'

/**
 * Where a link leads, as authored — minted by `linkTo` and accepted by
 * everything that places a link: row clicks, row actions, relation
 * display variants.
 *
 * It is a class rather than a shape so a hand-written object does not
 * typecheck — the factory is where the args tuple is checked against the
 * view's declared params, and a gate that can be walked around is not a
 * gate. The generic keeps the view it targets, so anything downstream
 * still knows the view's declared params.
 *
 * A target is one node whose members travel with the data ([[0129]]).
 * The host block asks for each half: the node once through `TO_NODE` —
 * the stable identifiers, hoisted into its `targets` registry — and
 * `VALUE_FOR` per record, with the registry index the node landed on.
 * A member authored as a value holds for all records; a member authored
 * as a function is read per record ([[0127]]); both travel with the
 * data, since the node carries identity and nothing else.
 */
export class LinkTarget<
  View extends Linkable = Linkable,
  Row = unknown,
> implements Nodeable<LinkTargetNode> {
  /** The view this link leads to, read at emit. */
  #source: () => View

  /** The args as authored: a tuple for all records, or a function of the record. */
  #args:
    | GetArgsFor<View['params']>
    | ((record: Row) => GetArgsFor<View['params']> | undefined)
    | undefined

  /** What the link shows, as authored: members for all records, or a function of the record. */
  #presentation:
    | Omit<LinkTargetValue, 'args'>
    | ((record: Row) => Omit<LinkTargetValue, 'args'> | undefined)
    | undefined

  /**
   * The surface the link opens in. It is part of the target's identity
   * rather than its presentation, so it is split off at intake and travels
   * on the node — which is also why only the value form can author it: the
   * node is built once, for all records.
   */
  #mode: TargetMode | undefined

  constructor(
    source: () => View,
    args?: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']> | undefined),
    presentation?:
      | (Omit<LinkTargetValue, 'args'> & { mode?: TargetMode })
      | ((record: Row) => Omit<LinkTargetValue, 'args'> | undefined)
  ) {
    this.#source = source
    this.#args = args

    if (typeof presentation === 'object') {
      const { mode, ...shown } = presentation
      this.#mode = mode
      this.#presentation = shown
    } else {
      this.#presentation = presentation
    }
  }

  /**
   * Builds the target node: the stable identifiers and nothing else
   * ([[0129]]). Two placements naming the same view share one registry
   * member, each carrying its own members with its data. The thunk is
   * read here, at emit, rather than where the target was declared — two
   * resources pointing at each other are an import cycle, and by the
   * time a node is built both modules have finished evaluating.
   */
  [TO_NODE](): LinkTargetNode {
    const view = this.#source()

    return {
      kind: 'link',
      resource: view.resource,
      view: view.name,
      // `page` is the default reading of an absent mode, so it never travels.
      ...(this.#mode !== undefined && this.#mode !== 'page' && { mode: this.#mode }),
    }
  }

  /**
   * Builds the per-record half for one record ([[0129]]). Returns
   * undefined when the args function declined the record — the target
   * does not exist for that record ([[0133]]). The value carries no
   * registry index; the consumer that hoisted the node stamps it.
   *
   * `requireLabel` states that this position renders an entry, which
   * needs text or an icon to show; a target resolving with neither is
   * reported through `report` and dropped. A row click passes false —
   * the row itself is the control.
   */
  [VALUE_FOR](
    record: Row,
    _node: LinkTargetNode,
    report: ReportDefect,
    options: { requireLabel?: boolean } = {}
  ): LinkTargetValue | undefined {
    let args: GetArgsFor<View['params']> | undefined

    if (typeof this.#args === 'function') {
      args = this.#args(record)
      if (args === undefined) {
        return undefined
      }
    } else {
      args = this.#args
    }

    const presentation =
      typeof this.#presentation === 'function' ? this.#presentation(record) : this.#presentation

    if (options.requireLabel === true) {
      if (presentation?.text === undefined && presentation?.icon === undefined) {
        return report('the link resolved with no text and no icon to show')
      }
    }

    return {
      ...(args !== undefined && args.length > 0 && { args: [...args] }),
      ...presentation,
    }
  }
}

/**
 * Makes a link target: the view it leads to, the args that address it,
 * and what it shows.
 *
 * A function is taken as readily as the view, for the import-cycle case;
 * the thunk is read at emit either way. The args tuple must match the
 * view's declared params in length and order ([[0130]]); a view with no
 * params takes none. Args and presentation given as functions are read
 * per record, with the record the host block holds ([[0127]]); given as
 * values, they hold for all records. Either way they travel with the
 * data — the target node carries the identifiers alone ([[0129]]).
 *
 * ```ts
 * linkTo(orderDetail, [row.id])
 * linkTo(() => sellerDetail, (seller) => [seller.id])
 * linkTo(customerDetail, [row.customerId], { text: 'View customer', icon: 'eye' })
 * ```
 */
export function linkTo<View extends Linkable, Row = unknown>(
  view: View | (() => View),
  // The args are required exactly when the view declares params: a
  // param-less view is a complete address and takes none, and a view
  // with params linked without them is an address that can never
  // resolve.
  ...rest: View['params'] extends readonly []
    ? [
        args?:
          GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']> | undefined),
        presentation?:
          | (Omit<LinkTargetValue, 'args'> & { mode?: TargetMode })
          | ((record: Row) => Omit<LinkTargetValue, 'args'> | undefined),
      ]
    : [
        args:
          GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']> | undefined),
        presentation?:
          | (Omit<LinkTargetValue, 'args'> & { mode?: TargetMode })
          | ((record: Row) => Omit<LinkTargetValue, 'args'> | undefined),
      ]
): LinkTarget<View, Row> {
  const read = typeof view === 'function' ? view : () => view
  return new LinkTarget(read, rest[0], rest[1])
}
