/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from './fields/main.ts'
import type { FieldRole } from './fields/roles.ts'

/**
 * What a lookup request answers with ([[0099]]): the fields the lookup
 * declares and the records matching the search query, in the order the resolver
 * returned them. Fields beside data, like any block — the data passes the
 * remapper at emit against these fields, so rows arrive ready to render.
 *
 * The answer is the same shape for every consumer. A picker's rows render
 * every field declared here, in this order; what taking a record writes is
 * the one narrowing an input carries, through its `LookupTarget` variant.
 *
 * An empty search query is valid: a picker opened before typing shows the
 * resolver's answer to it.
 */
export type LookupNode = {
  kind: 'lookup'
  fields: Field[]
  /** Role selections keyed by field name. Fields left out use the display role. */
  roles?: Partial<Record<string, FieldRole>>
  data: Record<string, unknown>[]
}
