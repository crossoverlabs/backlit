/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LookupTarget, VisitTarget } from '../targets.ts'

/**
 * An input that searches a lookup ([[0099]], [[0154]]): a picker that sends
 * the typed text and offers the records that match. The rows render every
 * field the lookup declares. `value` is the field whose value the input
 * writes — what the store keeps. `label` is the field the closed input
 * shows for it. Both name fields the lookup declares.
 *
 * `create` is where the picker offers to make the record it cannot find:
 * one complete visit target ([[0157]]), ordinarily opening a create view in
 * a dialog over the form being filled ([[0139]]).
 */
export type SearchInputVariant = {
  kind: 'search'
  lookup: LookupTarget
  value: string
  label: string
  create?: VisitTarget
}

/**
 * An input that lists every record a lookup answers with ([[0154]]): a
 * closed list, asked with an empty search query when its args are filled,
 * and asked again when one of them changes. `value` and `label` read as
 * they do on the search variant.
 */
export type OptionsInputVariant = {
  kind: 'options'
  lookup: LookupTarget
  value: string
  label: string
}
