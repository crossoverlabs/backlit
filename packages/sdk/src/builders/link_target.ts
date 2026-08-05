/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LinkTarget as LinkTargetNode } from '@backlit/contract'

import { TO_NODE } from '../symbols.ts'
import type { Linkable, Nodeable, ParamNames } from '../types.ts'

/**
 * Where a link leads, as authored — minted by `linkTo` and accepted by the
 * relation kinds' hints. Like every builder without slots it emits its node
 * through `TO_NODE`.
 *
 * It is a class rather than a shape so a hand-written object does not
 * typecheck — the factory is where the params map is checked against the
 * view's declaration, and a gate that can be walked around is not a gate. The
 * generic keeps the view it targets, so anything downstream that reads the
 * target still knows the view's declared params.
 */
export class LinkTarget<View extends Linkable = Linkable> implements Nodeable<LinkTargetNode> {
  /** The view this link leads to, read at emit. */
  #source: () => View

  /** Overrides for which record key supplies which param, when names diverge. */
  #params: Partial<Record<string, string>> | undefined

  constructor(source: () => View, params?: Partial<Record<View['params'][number], string>>) {
    this.#source = source
    this.#params = params
  }

  /**
   * Builds the wire target. The thunk is read here, at emit, rather than
   * where the field was declared — two resources pointing at each other are
   * an import cycle, and by the time a node is built both modules have
   * finished evaluating.
   *
   * The wire carries `argsKeys` — the keys to read off the related record, in
   * the view's declared param order ([[0098]]). A param with no override reads
   * a key of its own name, which is the ordinary case.
   */
  [TO_NODE](): LinkTargetNode {
    const view = this.#source()
    const params: ParamNames = view.params

    return {
      kind: 'link',
      resource: view.resource,
      view: view.name,
      argsKeys: params.map((name) => this.#params?.[name] ?? name),
    }
  }
}

/**
 * Makes a link target for a relation's hints: the view one of the related
 * records is shown by, given as the view itself so a view whose params a link
 * cannot fill cannot be named — global vocabulary, accepted where a kind says
 * it is.
 *
 * A function is taken as readily as the view, for the import-cycle case; the
 * thunk is read at emit either way. `params` maps a declared param name to
 * the key on the related record that supplies it, and is only needed where
 * the two diverge — a param not named reads a key of its own name.
 *
 * ```ts
 * fields.ref('category', {
 *   to: () => categories,
 *   displayKey: 'name',
 *   displayHint: linkTo(() => categoryDetail),
 * })
 * ```
 */
export function linkTo<View extends Linkable>(
  view: View | (() => View),
  options?: { params?: Partial<Record<View['params'][number], string>> }
): LinkTarget<View> {
  const read = typeof view === 'function' ? view : () => view
  return new LinkTarget(read, options?.params)
}
