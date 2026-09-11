/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Widgets } from './widgets/main.ts'
import type { TableNode } from './table.ts'
import type { ItemListNode } from './item_list.ts'
import type { ItemTimelineNode } from './item_timeline.ts'
import type { RecordTimelineNode } from './record_timeline.ts'
import type { RecordListNode } from './record_list.ts'
import type { PanelNode } from './panel.ts'
import type { CalloutNode } from './callout.ts'
import type { SectionNode } from './section.ts'
import type { DatalistNode } from './datalist.ts'
import type { GroupNode } from './group.ts'
import type { WidgetGroupNode } from './widget_group.ts'
import type { FormFieldsNode, FormNode, FormRepeaterNode } from './form.ts'
import type { SegmentsNode } from './segments.ts'

/**
 * The registry of block kinds, keyed by each kind's `kind` discriminant. `Block`
 * is derived from it, so this interface — not a hand-written union — is the one
 * place the set of blocks is declared. It is the block-tier counterpart of
 * `Fields` and is augmented the same way ([[0018]]):
 *
 * ```ts
 * declare module '@backlit/contract' {
 *   interface Blocks {
 *     chart: ChartNode
 *   }
 * }
 * ```
 *
 * It extends `Widgets` so a widget kind is declared once, in the family a widget
 * group narrows its slot to, and reaches every content slot from here without
 * being listed twice. Each member's value must carry a `kind` literal equal to
 * its key, or it will not slot into the discriminated union.
 */
export interface Blocks extends Widgets {
  'table': TableNode
  'record-list': RecordListNode
  'item-list': ItemListNode
  'record-timeline': RecordTimelineNode
  'item-timeline': ItemTimelineNode
  'panel': PanelNode
  'form': FormNode
  'form-fields': FormFieldsNode
  'form-repeater': FormRepeaterNode
  'callout': CalloutNode
  'section': SectionNode
  'datalist': DatalistNode
  'group': GroupNode
  'widget-group': WidgetGroupNode
  'segments': SegmentsNode
}

/**
 * Everything that may sit in a content slot. Derived from `Blocks` through an
 * indexed access, which TypeScript resolves lazily against the merged interface,
 * so an augmented member — of `Blocks` or of `Widgets` — flows into every
 * consumer automatically.
 */
export type Block = Blocks[keyof Blocks]

export * from './widgets/main.ts'
export * from './rows.ts'
export * from './table.ts'
export * from './record_list.ts'
export * from './item_list.ts'
export * from './record_timeline.ts'
export * from './item_timeline.ts'
export * from './panel.ts'
export * from './callout.ts'
export * from './section.ts'
export * from './datalist.ts'
export * from './group.ts'
export * from './widget_group.ts'
export * from './form.ts'
export * from './segments.ts'
