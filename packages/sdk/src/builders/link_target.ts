/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LinkTargetAddress, LinkTargetValue } from '@backlit/contract'

import { TO_NODE } from '../symbols.ts'
import { ViewTargetReference } from './view_target_reference.ts'
import type { GetArgsFor, Linkable, ViewTargetOptions } from '../types.ts'

/**
 * Where existing content leads when it is activated. It is minted by
 * `linkTo` and attached to a field or a table row.
 *
 * It is a class rather than a shape so a hand-written object does not
 * typecheck — the factory is where the args tuple is checked against the
 * view's declared params, and a gate that can be walked around is not a
 * gate. The generic keeps the view it targets, so anything downstream
 * still knows the view's declared params.
 *
 * The address is stable and the args can be read per record. The link
 * owns no control presentation and cannot remove its parent content.
 */
export class LinkTarget<View extends Linkable = Linkable, Row = unknown> {
  #reference: ViewTargetReference<View, Row>

  constructor(
    source: () => View,
    args?: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']>),
    options: ViewTargetOptions<View, Row> = {}
  ) {
    this.#reference = new ViewTargetReference(source, args, options)
  }

  /**
   * Builds the target node: the stable identifiers and nothing else
   * ([[0129]]). Two link placements naming the same view share one registry
   * member, each carrying its own members with its data. The thunk is
   * read here, at emit, rather than where the target was declared — two
   * resources pointing at each other are an import cycle, and by the
   * time a node is built both modules have finished evaluating.
   */
  [TO_NODE](): LinkTargetAddress {
    return {
      kind: 'link',
      ...this.#reference.address(),
    }
  }

  /**
   * Completes the address for one record. Missing args are an authoring
   * error. A link does not have a skipped state.
   */
  valueFor(record: Row): LinkTargetValue {
    return this.#reference.valueFor(record)
  }
}

/**
 * Makes a navigation attachment for existing content.
 *
 * A function is taken as readily as the view, for the import-cycle case;
 * the thunk is read at emit either way. The args tuple must match the
 * view's declared params in length and order ([[0130]]); a view with no
 * params takes none. Args given as a function are read per record, with
 * the record the host block holds ([[0127]]); args given as a value hold
 * for all records. The optional mode is stable and stays with the address.
 * The optional filters are the state the view opens with ([[0169]]), typed
 * from the view's own declaration, read per record when given as a
 * function.
 *
 * ```ts
 * linkTo(orderDetail, [row.id])
 * linkTo(() => sellerDetail, (seller) => [seller.id])
 * linkTo(customerDetail, [row.customerId], { mode: 'drawer' })
 * linkTo(() => dealList, [], { filters: (row) => ({ stage: [row.stage] }) })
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
        args?: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']>),
        options?: ViewTargetOptions<View, Row>,
      ]
    : [
        args: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']>),
        options?: ViewTargetOptions<View, Row>,
      ]
): LinkTarget<View, Row> {
  const read = typeof view === 'function' ? view : () => view
  return new LinkTarget(read, rest[0], rest[1])
}
