/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_LOOKUP_NOT_DESIGNED } from '../errors.ts'

/**
 * Where a lookup fetches its candidates, as authored. Reserved vocabulary:
 * the class exists so a kind's hints can declare they will accept one, and
 * nothing mints it yet — the lookup request shape is not designed.
 */
export class LookupTarget {
  /** Never minted yet; the shape arrives with the lookup design. */
  private constructor() {}
}

/**
 * Reserved: the lookup request shape is not designed yet — it is a fourth
 * request shape beside the view, the partial and the action, and it is not
 * only for relations ([[0094]] settled addresses; candidates for any input
 * could be looked up). It throws rather than authoring a seam that silently
 * does nothing — the vocabulary lands with the design.
 */
export function lookupVia(_source?: unknown): LookupTarget {
  throw new E_LOOKUP_NOT_DESIGNED([])
}
