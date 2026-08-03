/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RelationTargetInput } from '../../types.ts'

/**
 * Turns an authored relation target into the one the node carries: the view is
 * given as the view itself and what travels is its resource and its id
 * ([[0093]]).
 *
 * It runs at emit rather than where the field is declared, which is what makes
 * the deferred form work — two resources pointing at each other are an import
 * cycle, and by the time a node is built both modules have finished evaluating.
 */
export function toRelationTarget<Target extends RelationTargetInput>(
  target: Target
): Omit<Target, 'linkTo'> & { resource: string; view: string } {
  const { linkTo, ...rest } = target
  const view = typeof linkTo === 'function' ? linkTo() : linkTo

  return { ...rest, resource: view.resource, view: view.id }
}
