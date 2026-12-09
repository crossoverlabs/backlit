/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BacklitResponse, ViewTargetAddress } from '@usebacklit/protocol'

import type { Context } from './context.ts'

/**
 * What a call gives: one Backlit response, or a stream of whole Backlit
 * responses. The author of the view or the action decides which.
 */
export type CallResult = BacklitResponse | AsyncIterable<BacklitResponse>

/**
 * The address of a view: `{ resource, view }`. A `redirect` response gives
 * the same shape.
 */
export type ViewAddress = Pick<ViewTargetAddress, 'resource' | 'view'>

/** The address of an action: `{ resource, action }`. */
export type ActionAddress = {
  resource: string
  action: string
}

/**
 * Runs the rest of the chain, and gives its result. A second call does
 * nothing and returns `undefined`.
 */
export type NextFn = () => Promise<CallResult>

/**
 * A middleware wraps a call. It can add to the context and call `next()`. It
 * can return a Backlit response and not call `next()`, and then the view or
 * the action does not run. It can read or replace the result after `next()`.
 *
 * When the call streams, `next()` returns the iterable before a response is
 * sent. A middleware that needs the end of the stream wraps the iterable
 * itself.
 */
export type Middleware = (ctx: Context, next: NextFn) => Promise<CallResult>

/**
 * One view or one action, as the core runs it.
 */
export interface Handler {
  /** Whether the view or the action runs with no user. */
  public: boolean

  /**
   * Runs the view or the action. A view gets `undefined` as its input.
   */
  call(ctx: Context, input: unknown): Promise<BacklitResponse> | AsyncIterable<BacklitResponse>
}

/**
 * Finds the handler of an address. Each method gives `undefined` for an
 * address that it does not know. Each method is async, so that a resource can
 * load lazily.
 */
export interface Resolver {
  view(address: ViewAddress): Promise<Handler | undefined>
  action(address: ActionAddress): Promise<Handler | undefined>
}

/**
 * What `App.resolve` gives for an address. `isPublic` is `false` when the
 * address does not exist.
 */
export type Resolution = {
  exists: boolean
  isPublic: boolean
}
