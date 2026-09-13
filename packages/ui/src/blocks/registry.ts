/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { WidgetBlock } from './widget_block.tsx'
import { FormBlock } from './form_block.tsx'
import { TableBlock } from './table_block.tsx'
import { ItemListBlock } from './item_list_block.tsx'
import { ItemTimelineBlock } from './item_timeline_block.tsx'
import { RecordTimelineBlock } from './record_timeline_block.tsx'
import { RecordListBlock } from './record_list_block.tsx'
import { ZoneBlock } from './zone_block.tsx'
import { PanelBlock } from './panel_block.tsx'
import { FiltersBlock } from './filters_block.tsx'
import { SegmentsBlock } from './segments_block.tsx'
import { TabsBlock } from './tabs_block.tsx'
import { FormFieldsBlock } from './form_fields_block.tsx'
import { FormRepeaterBlock } from './form_repeater_block.tsx'
import { CalloutBlock } from './callout_block.tsx'
import { SectionBlock } from './section_block.tsx'
import { DatalistBlock } from './datalist_block.tsx'
import { GroupBlock } from './group_block.tsx'
import { WidgetGroupBlock } from './widget_group_block.tsx'
import { MarkdownPreviewBlock } from './markdown_preview_block.tsx'
import { BuiltinMarkdown } from '../primitives/markdown.tsx'
import type { BlockNode, BlockRegistry } from '../types.ts'

const warnedKinds = new Set<string>()

/**
 * Renders any node whose kind has no component registered. It warns once in
 * development and draws nothing, so an unrecognised kind leaves a gap in the
 * page rather than throwing while rendering.
 *
 * It is not exported: it is reached as the registry's `fallback` entry, which is
 * also how an application replaces it.
 */
function FallbackBlock({ node }: { node: BlockNode }): null {
  if (!warnedKinds.has(node.kind)) {
    warnedKinds.add(node.kind)
    console.warn(`[backlit] no block registered for node kind "${node.kind}".`)
  }
  return null
}

/**
 * The components Backlit renders each node kind with, which a host's own
 * entries are layered on top of.
 *
 * It is kept out of the context module deliberately. These components read the
 * context through `useBacklit`, so putting them in that module would make it
 * import itself through them.
 */
export const builtinBlocks: BlockRegistry = {
  'zone': ZoneBlock,
  'widget': WidgetBlock,
  'form': FormBlock,
  'table': TableBlock,
  'record-list': RecordListBlock,
  'item-list': ItemListBlock,
  'record-timeline': RecordTimelineBlock,
  'item-timeline': ItemTimelineBlock,
  'panel': PanelBlock,
  'filters': FiltersBlock,
  'segments': SegmentsBlock,
  'tabs': TabsBlock,
  'callout': CalloutBlock,
  'section': SectionBlock,
  'datalist': DatalistBlock,
  'group': GroupBlock,
  'form-fields': FormFieldsBlock,
  'form-repeater': FormRepeaterBlock,
  'widget-group': WidgetGroupBlock,
  'markdown-preview': MarkdownPreviewBlock,
  'markdown': BuiltinMarkdown,
  'fallback': FallbackBlock,
}
