/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type {
  Field,
  LinkTarget,
  LinkTargetValue,
  RecordTimelineNode,
  RecordTimelineRow,
  TimelineItem,
} from '@backlit/contract'

import { rowActionsOf } from './table_actions.tsx'
import { TimelineItems } from './item_timeline_block.tsx'

/**
 * Reads where a row leads: its `$click` value merged with the registry
 * member it references ([[0129]]), as one complete link.
 */
function rowLinkOf(node: RecordTimelineNode, row: RecordTimelineRow): LinkTarget | undefined {
  const click = row.$click as ({ target: number } & LinkTargetValue) | undefined
  if (click === undefined || node.targets === undefined) {
    return undefined
  }

  const address = node.targets[click.target]
  if (address === undefined || address.kind !== 'link') {
    return undefined
  }

  return {
    ...address,
    ...(click.args !== undefined && click.args.length > 0 && { args: click.args }),
    ...(click.search !== undefined && { search: click.search }),
  }
}

/**
 * Projects one row into a timeline item ([[0162]]): each declared position
 * takes its fields with the row's values beside them, and the click and
 * the actions are joined with the registry members they reference
 * ([[0129]]).
 */
function itemOf(node: RecordTimelineNode, row: RecordTimelineRow): TimelineItem {
  const entriesOf = (fields: Field[]) => fields.map((field) => ({ field, value: row[field.name] }))
  const { marker, time, title, description, meta, body } = node.fields

  const item: TimelineItem = { time: entriesOf(time), title: entriesOf(title) }
  if (marker !== undefined) {
    item.marker = entriesOf(marker)
  }
  if (description !== undefined) {
    item.description = entriesOf(description)
  }
  if (meta !== undefined) {
    item.meta = entriesOf(meta)
  }
  if (body !== undefined) {
    item.body = entriesOf(body)
  }

  const click = rowLinkOf(node, row)
  if (click !== undefined) {
    item.click = click
  }

  if (row.$actions !== undefined && row.$actions.length > 0) {
    item.actions = rowActionsOf(node.targets ?? [], row.$actions, row)
  }

  return item
}

/**
 * Renders a `record-timeline` node: events read through the fields on the
 * node. The block projects each row into a timeline item once and hands
 * the items to the body it shares with the item timeline ([[0162]]).
 */
export function RecordTimelineBlock({ node }: { node: RecordTimelineNode }): React.ReactElement {
  if (node.data.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No events.</p>
  }

  return (
    <TimelineItems
      items={node.data.map((row) => itemOf(node, row))}
      {...(node.density !== undefined && { density: node.density })}
      {...(node.pagination !== undefined && { pagination: node.pagination })}
    />
  )
}
