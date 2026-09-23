/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RecordLike } from '../types.ts'
import { RecordListBuilder } from './record_list.ts'
import { ItemListBuilder, type ListItemBuilder } from './item_list.ts'

/**
 * Defines a list from the rows it shows. The rows come first so their type
 * reaches every callback the list accepts ([[0127]]).
 *
 * Without a callback, the list is a record list: one set of fields on the
 * node reads every row ([[0159]]). With a callback, the list is an item
 * list: the callback runs once per row and describes that row on its own
 * ([[0161]]).
 */
export function list<Row extends RecordLike>(data: Row[]): RecordListBuilder<Row>
export function list<Row extends RecordLike>(
  data: Row[],
  configure: (item: ListItemBuilder<Row>, row: Row) => void
): ItemListBuilder<Row>
export function list<Row extends RecordLike>(
  data: Row[],
  configure?: (item: ListItemBuilder<Row>, row: Row) => void
): RecordListBuilder<Row> | ItemListBuilder<Row> {
  return configure === undefined
    ? new RecordListBuilder(data)
    : new ItemListBuilder(data, configure)
}
