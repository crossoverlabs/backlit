/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RecordLike } from '../types.ts'
import { RecordTimelineBuilder } from './record_timeline.ts'
import { ItemTimelineBuilder, type TimelineItemBuilder } from './item_timeline.ts'

/**
 * Defines a timeline from the rows it shows. The rows come first so their
 * type reaches every callback the timeline accepts ([[0127]]).
 *
 * Without a callback, the timeline is a record timeline: one set of fields
 * on the node reads every row. With a callback, the timeline is an item
 * timeline: the callback runs once per row and describes that row on its
 * own ([[0162]]).
 */
export function timeline<Row extends RecordLike>(data: Row[]): RecordTimelineBuilder<Row>
export function timeline<Row extends RecordLike>(
  data: Row[],
  configure: (item: TimelineItemBuilder<Row>, row: Row) => void
): ItemTimelineBuilder<Row>
export function timeline<Row extends RecordLike>(
  data: Row[],
  configure?: (item: TimelineItemBuilder<Row>, row: Row) => void
): RecordTimelineBuilder<Row> | ItemTimelineBuilder<Row> {
  return configure === undefined
    ? new RecordTimelineBuilder(data)
    : new ItemTimelineBuilder(data, configure)
}
