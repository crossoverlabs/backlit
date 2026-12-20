/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  HandlerAddress,
  HandlerKind,
  ResolvedHandler,
  ResolverContract,
} from '@usebacklit/foundation/types'

/**
 * In-memory resolver for adapter tests.
 */
export class InMemoryResolver implements ResolverContract {
  #handlers = {
    view: new Map<string, ResolvedHandler>(),
    zone: new Map<string, ResolvedHandler>(),
    action: new Map<string, ResolvedHandler>(),
  }

  add(
    kind: HandlerKind,
    address: Pick<HandlerAddress, 'resource' | 'name'>,
    handler: ResolvedHandler
  ) {
    this.#handlers[kind].set(`${address.resource}.${address.name}`, handler)
    return this
  }

  addView(address: Pick<HandlerAddress, 'resource' | 'name'>, handler: ResolvedHandler) {
    return this.add('view', address, handler)
  }

  addZone(address: Pick<HandlerAddress, 'resource' | 'name'>, handler: ResolvedHandler) {
    return this.add('zone', address, handler)
  }

  addAction(address: Pick<HandlerAddress, 'resource' | 'name'>, handler: ResolvedHandler) {
    return this.add('action', address, handler)
  }

  async resolve(address: HandlerAddress): Promise<ResolvedHandler | null> {
    return this.#handlers[address.kind].get(`${address.resource}.${address.name}`) ?? null
  }
}
