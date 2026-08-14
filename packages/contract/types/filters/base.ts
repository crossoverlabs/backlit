/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * What every filter declares. Filters are not fields: a field describes a
 * value a record holds, a filter describes how a query narrows. The two
 * vocabularies differ at almost every kind — a boolean field has two states
 * while a toggle filter has three, a date input is one value while a date
 * filter is a range — so filters keep their own registry and share nothing
 * with `Fields` but the mechanism.
 */
export type FilterBase = {
  /** The key for the value in the owning zone's URL namespace. */
  name: string
  /** The label the control shows. */
  label: string
}
