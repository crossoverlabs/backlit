/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LinkTargetValue, TargetMode, ViewTargetAddress } from '@backlit/contract'

import { E_VIEW_TARGET_ARGS_MISMATCH } from '../errors.ts'
import type { GetArgsFor, Linkable } from '../types.ts'
import { assertTargetArgsAreDefined } from './target_args.ts'

/** Owns the address and args that link and visit targets share. */
export class ViewTargetReference<View extends Linkable = Linkable, Row = unknown> {
  #source: () => View
  #args: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']>) | undefined
  #mode: TargetMode | undefined

  constructor(
    source: () => View,
    args?: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']>),
    options: { mode?: TargetMode } = {}
  ) {
    this.#source = source
    this.#args = args
    this.#mode = options.mode
  }

  address(): ViewTargetAddress {
    const view = this.#source()

    return {
      resource: view.resource,
      view: view.name,
      ...(this.#mode !== undefined && this.#mode !== 'page' && { mode: this.#mode }),
    }
  }

  valueFor(record: Row): LinkTargetValue {
    const view = this.#source()
    const args = typeof this.#args === 'function' ? this.#args(record) : this.#args
    const received = args?.length ?? 0
    if (received !== view.params.length) {
      throw new E_VIEW_TARGET_ARGS_MISMATCH([
        view.resource,
        view.name,
        view.params.length,
        received,
      ])
    }
    assertTargetArgsAreDefined(view.resource, view.name, args)

    return {
      ...(args !== undefined && args.length > 0 && { args: [...args] }),
    }
  }
}
