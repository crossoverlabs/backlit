/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from './fields.ts'

/**
 * One record shown through the fields chosen for it — an order's number, status
 * and channel, a customer's name and email.
 *
 * It is a table with its cardinality swapped: the same split between the fields
 * that describe the values and the values themselves, over one record instead of
 * many. Everything a field already decides — how a date reads, whether an enum
 * is a badge, what a relation links to — decides the same way here, because it
 * is the same field.
 *
 * Being drawn as labels beside values is one answer to that, not what the node
 * means. The same record is a two-column card on a wide screen, a stacked list
 * on a phone, and a line of text over a tool call, and how many columns it flows
 * into is never authored.
 *
 * It holds no other nodes. A property large enough to need one is large enough
 * to want a heading of its own, which is what a section is for.
 */
export type DatalistNode = {
  kind: 'datalist'
  meta: {
    /** The fields to show, in the order they are drawn. */
    fields: Field[]
    /**
     * Sets of field names that read as peers — a first and last name, an email
     * and a phone number — given as one set per entry.
     *
     * A field left out of every set stands on its own, which is the ordinary
     * case. Peers are drawn together and the ones on their own are drawn one
     * under another; what that looks like is decided by whatever draws them,
     * and how many sit on a line is never stated here.
     *
     * A set is drawn where its first member falls in `fields`, so the order of
     * the list is what the reader sees either way.
     */
    rows?: string[][]
  }
  /**
   * The record itself, keyed by field name. A field with no value is kept rather
   * than dropped, so an empty property reads as empty instead of vanishing.
   */
  data: Record<string, unknown>
}
