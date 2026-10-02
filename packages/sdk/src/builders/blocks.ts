/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'
import type { Block } from '@backlit/contract'
import type { StandardSchemaV1 } from '@standard-schema/spec'

import { form } from './form.ts'
import { embed } from './embed.ts'
import { list } from './list.ts'
import { tab, tabs } from './tabs.ts'
import { group } from './group.ts'
import { panel } from './panel.ts'
import { table } from './table.ts'
import { callout } from './callout.ts'
import { section } from './section.ts'
import { datalist } from './datalist.ts'
import { segments } from './segments.ts'
import { timeline } from './timeline.ts'
import type { FilterBar } from '../filter_bar.ts'
import type { TabBuilder } from './tabs.ts'
import type { FormBuilder } from './form.ts'
import type { EmbedBuilder } from './embed.ts'
import type { TableBuilder } from './table.ts'
import type { DatalistBuilder } from './datalist.ts'
import type { RecordListBuilder } from './record_list.ts'
import type { ActionDefinition } from '../action_definition.ts'
import type { ZoneDefinition } from '../zone_definition.ts'
import type { RecordTimelineBuilder } from './record_timeline.ts'
import type { SegmentableFilters, SegmentsOptions } from './segments.ts'
import type { ItemListBuilder, ListItemBuilder } from './item_list.ts'
import type { ItemTimelineBuilder, TimelineItemBuilder } from './item_timeline.ts'
import type {
  ExtractFilterValue,
  ParamNames,
  Producer,
  RecordLike,
  StateBinding,
} from '../types.ts'

/**
 * The factory behind the `blocks` export: one method for each block a
 * resolver places in a content slot, the way `fields` has one method for
 * each field kind. A resolver imports `blocks` and nothing else for its
 * layout.
 *
 * It is macroable, as the other factories are, so a host can add a block
 * of its own with `BlocksFactory.macro(...)`.
 */
export class BlocksFactory extends Macroable {
  /**
   * Defines a section, with a heading when it needs one.
   */
  section(title?: string) {
    return section(title)
  }

  /**
   * Defines a panel from the blocks it holds.
   */
  panel(content: Producer[]) {
    return panel(content)
  }

  /**
   * Defines a group from the blocks it keeps together.
   */
  group(content: Producer[]) {
    return group(content)
  }

  /**
   * Defines a callout from its text.
   */
  callout(text: string) {
    return callout(text)
  }

  /**
   * Defines a datalist from the one record it shows.
   */
  datalist<Row extends RecordLike>(data: Row): DatalistBuilder<Row> {
    return datalist(data)
  }

  /**
   * Defines a table from the rows it shows.
   */
  table<Row extends RecordLike>(data: Row[]): TableBuilder<Row> {
    return table(data)
  }

  /**
   * Defines a list from the rows it shows. Without a callback, the list is a
   * record list ([[0159]]). With a callback, the list is an item list
   * ([[0161]]).
   */
  list<Row extends RecordLike>(data: Row[]): RecordListBuilder<Row>
  list<Row extends RecordLike>(
    data: Row[],
    configure: (item: ListItemBuilder<Row>, row: Row) => void
  ): ItemListBuilder<Row>
  list<Row extends RecordLike>(
    data: Row[],
    configure?: (item: ListItemBuilder<Row>, row: Row) => void
  ): RecordListBuilder<Row> | ItemListBuilder<Row> {
    return configure === undefined ? list(data) : list(data, configure)
  }

  /**
   * Defines a timeline from the rows it shows. Without a callback, the
   * timeline is a record timeline. With a callback, the timeline is an item
   * timeline ([[0162]]).
   */
  timeline<Row extends RecordLike>(data: Row[]): RecordTimelineBuilder<Row>
  timeline<Row extends RecordLike>(
    data: Row[],
    configure: (item: TimelineItemBuilder<Row>, row: Row) => void
  ): ItemTimelineBuilder<Row>
  timeline<Row extends RecordLike>(
    data: Row[],
    configure?: (item: TimelineItemBuilder<Row>, row: Row) => void
  ): RecordTimelineBuilder<Row> | ItemTimelineBuilder<Row> {
    return configure === undefined ? timeline(data) : timeline(data, configure)
  }

  /**
   * Defines a segments block from the binding of a one-filter declaration.
   */
  segments<const Filters extends SegmentableFilters>(
    binding: StateBinding<FilterBar<Filters>>,
    options?: SegmentsOptions<ExtractFilterValue<Filters[0]> & string>
  ) {
    return segments(binding, options)
  }

  /**
   * Defines one tab from its name and its title.
   */
  tab(name: string, title: string) {
    return tab(name, title)
  }

  /**
   * Defines a tabs block from the tabs it holds.
   */
  tabs(items: TabBuilder[]) {
    return tabs(items)
  }

  /**
   * Creates a form from the action it submits to ([[0083]]).
   */
  form<Schema extends StandardSchemaV1<Record<string, unknown>, unknown>>(
    action: ActionDefinition<string, string, Schema, ParamNames>
  ): FormBuilder<StandardSchemaV1.InferInput<Schema>> {
    return form(action)
  }

  /**
   * Embeds a zone that a resource defines ([[0208]]), with the args for its
   * params. A zone without params takes no args.
   */
  embed<Produces extends Block, Initial, Params extends ParamNames>(
    zone: ZoneDefinition<string, string, Params, any, Produces, Initial>,
    ...args: Params extends readonly []
      ? []
      : [values: { readonly [Index in keyof Params]: string | number }]
  ): EmbedBuilder<Produces, Initial> {
    return embed(zone, ...args)
  }
}

/** The block builders, and where a host's own blocks are added. */
export const blocks = new BlocksFactory()
