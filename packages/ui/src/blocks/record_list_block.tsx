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
  ListItem,
  RecordListNode,
  RecordListRow,
} from '@backlit/contract'

import { ListItems } from './item_list_block.tsx'
import { rowActionsOf } from './table_actions.tsx'

/**
 * Reads where a row leads: its `$click` value merged with the registry
 * member it references ([[0129]]), as one complete link.
 */
function rowLinkOf(node: RecordListNode, row: RecordListRow): LinkTarget | undefined {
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
 * Projects one row into a list item ([[0161]]): each declared position
 * takes its fields with the row's values beside them, the click and the
 * actions are joined with the registry members they reference ([[0129]]).
 * A declared position with no values still exists on the item, so its
 * column keeps its width down the list.
 */
function itemOf(node: RecordListNode, row: RecordListRow): ListItem {
  const entriesOf = (fields: Field[]) => fields.map((field) => ({ field, value: row[field.name] }))
  const { leading, title, description, meta, trailing } = node.fields

  const item: ListItem = { title: entriesOf(title) }
  if (leading !== undefined) {
    item.leading = entriesOf(leading)
  }
  if (description !== undefined) {
    item.description = entriesOf(description)
  }
  if (meta !== undefined) {
    item.meta = entriesOf(meta)
  }
  if (trailing !== undefined) {
    item.trailing = entriesOf(trailing)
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
 * Renders a `record-list` node: records shown through five positions on a
 * row ([[0159]]). Every row is read through the fields on the node, so the
 * block projects each row into a list item once and hands the items to the
 * body it shares with the item list ([[0161]]).
 */
export function RecordListBlock({ node }: { node: RecordListNode }): React.ReactElement {
  if (node.data.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No records.</p>
  }

  return (
    <ListItems
      items={node.data.map((row) => itemOf(node, row))}
      {...(node.density !== undefined && { density: node.density })}
      {...(node.pagination !== undefined && { pagination: node.pagination })}
    />
  )
}
