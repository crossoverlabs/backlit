/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type {
  Block,
  Blocks,
  GroupNode,
  SectionNode,
  StatWidget,
  TableNode,
  ViewNode,
  Widget,
  WidgetGroupNode,
  ZoneNode,
} from '@backlit/contract'

import { table } from '../src/builders/table.ts'
import { group } from '../src/builders/group.ts'
import { section } from '../src/builders/section.ts'
import { RESOLVE, RESOLVE_FOR, TO_NODE } from '../src/symbols.ts'
import { widgets } from '../src/builders/widgets/factory.ts'
import { zone, type ZoneBuilder } from '../src/builders/zone.ts'
import { toNodes, toZoneNode } from '../src/utils.ts'
import { RequestContext } from '../src/request_context.ts'
import type { Nodeable, Producer, Resolvable } from '../src/types.ts'

/*
 * These assert on types rather than values, so what proves them is `tsc
 * --noEmit` over this file, not the run. The `@ts-expect-error` cases fail the
 * typecheck if the line they precede ever starts compiling — they are the half
 * that catches a constraint being loosened by accident.
 */
const ctx = new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'overview' })

test.group('Types | the block family', () => {
  test('reach Block through the Widgets interface it extends', ({ expectTypeOf }) => {
    // `Blocks extends Widgets`, and `keyof` picks up inherited members — which
    // is the whole mechanism by which a widget kind is declared once and lands
    // in every content slot ([[0058]]).
    expectTypeOf<'stat'>().toExtend<keyof Blocks>()
    expectTypeOf<StatWidget>().toExtend<Block>()
  })

  test('carry containers and blocks in the same union', ({ expectTypeOf }) => {
    expectTypeOf<TableNode>().toExtend<Block>()
    expectTypeOf<GroupNode>().toExtend<Block>()
    expectTypeOf<SectionNode>().toExtend<Block>()
    expectTypeOf<WidgetGroupNode>().toExtend<Block>()
  })

  test('keep Widget narrower than Block', ({ expectTypeOf }) => {
    expectTypeOf<Widget>().toExtend<Block>()
    expectTypeOf<TableNode>().not.toExtend<Widget>()
    expectTypeOf<SectionNode>().not.toExtend<Widget>()
  })
})

test.group('Types | slots', () => {
  test("narrow a widget group's slot to the widget family", ({ expectTypeOf }) => {
    // Widened by a plain union, not a generic: the wire admits any zone here and
    // the SDK is what refuses a table-producing one ([[0061]]).
    expectTypeOf<WidgetGroupNode['slots']['content']>().toEqualTypeOf<(Widget | ZoneNode)[]>()
    expectTypeOf<TableNode>().not.toExtend<WidgetGroupNode['slots']['content'][number]>()
  })

  test('leave a section and a view open to any block', ({ expectTypeOf }) => {
    expectTypeOf<GroupNode['slots']['content']>().toEqualTypeOf<(Block | ZoneNode)[]>()
    expectTypeOf<SectionNode['slots']['content']>().toEqualTypeOf<(Block | ZoneNode)[]>()
    expectTypeOf<ViewNode['slots']['content']>().toEqualTypeOf<(Block | ZoneNode)[]>()
  })

  test('keep a zone out of a zone, structurally', ({ expectTypeOf }) => {
    // A zone's slot is produced, so nothing authored sits in it ([[0056]]). The
    // guarantee is that ZoneNode is absent from the Blocks registry, so `Block`
    // excludes it and the slot below cannot hold one ([[0061]]).
    expectTypeOf<ZoneNode['slots']['content']>().toEqualTypeOf<Block[]>()
    expectTypeOf<ZoneNode>().not.toExtend<Block>()
    expectTypeOf<'zone'>().not.toExtend<keyof Blocks>()
  })

  test('give a widget no slot at all, so a walk stops at it', ({ expectTypeOf }) => {
    // A slot would make the stat a container ([[0055]]) and admit a zone inside
    // a figure ([[0056]]). Its absence is the structural guarantee.
    expectTypeOf<StatWidget>().not.toHaveProperty('slots')
  })
})

test.group('Types | composition', () => {
  test('accept a widget in a widget group', ({ expectTypeOf }) => {
    expectTypeOf(widgets.group).toBeCallableWith([widgets.stat('Orders', '1,204')])
  })

  test('refuse anything but a widget in a widget group', () => {
    // @ts-expect-error a table is not a widget, so it cannot sit in the group
    widgets.group([table([]).setFields([])])

    // @ts-expect-error a section is not a widget either
    widgets.group([section('Revenue')])
  })

  test('accept a bare widget wherever a block goes', ({ expectTypeOf }) => {
    // Case two of the composition: a widget directly beside a table, with no
    // group around it.
    expectTypeOf(section('Revenue').setContent).toBeCallableWith([
      widgets.stat('Orders', '1,204'),
      table([]).setFields([]),
    ])
  })

  test('accept different block kinds and nesting in a generic group', ({ expectTypeOf }) => {
    expectTypeOf(group).toBeCallableWith([
      widgets.stat('Orders', '1,204'),
      table([]).setFields([]),
      section('Revenue'),
      group([]),
    ])
  })

  test('take a section with no heading, for a band that reads as one', ({ expectTypeOf }) => {
    expectTypeOf(section).toBeCallableWith()
  })

  test('require the parts a node cannot render without', () => {
    // @ts-expect-error a stat renders neither a naked number nor a bare label
    widgets.stat('Total revenue')
  })
})

test.group('Types | the resolve seam', () => {
  test('make a container Resolvable and a leaf Nodeable', ({ expectTypeOf }) => {
    expectTypeOf(section('Revenue')).toExtend<Resolvable<SectionNode>>()
    expectTypeOf(group([])).toExtend<Resolvable<GroupNode>>()
    expectTypeOf(widgets.group([])).toExtend<Resolvable<WidgetGroupNode>>()
    expectTypeOf(widgets.stat('Orders', '1,204')).toExtend<Nodeable<StatWidget>>()
  })

  test('give a leaf no resolve path and a container no convert path', ({ expectTypeOf }) => {
    expectTypeOf(widgets.stat('Orders', '1,204')).not.toHaveProperty(RESOLVE)
    expectTypeOf(section('Revenue')).not.toHaveProperty(TO_NODE)
  })

  test('return the node each builder is for', ({ expectTypeOf }) => {
    expectTypeOf(section('Revenue')[RESOLVE]).returns.resolves.toEqualTypeOf<SectionNode>()
    expectTypeOf(group([])[RESOLVE]).returns.resolves.toEqualTypeOf<GroupNode>()
    expectTypeOf(widgets.group([])[RESOLVE]).returns.resolves.toEqualTypeOf<WidgetGroupNode>()
    expectTypeOf(widgets.stat('Orders', '1,204')[TO_NODE]).returns.toExtend<StatWidget>()
  })

  test('bubble a bare zone on a partial, never the container', ({ expectTypeOf }) => {
    // A container emits no chrome on a partial ([[0056]]), and what it bubbles is
    // the boundary itself — the only thing a partial request can be asking for.
    expectTypeOf(section('Revenue')[RESOLVE_FOR]).returns.resolves.toEqualTypeOf<
      ZoneNode | undefined
    >()
  })

  test('keep the family while resolving', ({ expectTypeOf }) => {
    // Resolving is generic, so a group's slot comes back as the widget family
    // rather than widening to `Block` on the way through — plus the zone a slot
    // accepts alongside its own nodes.
    const widgetProducers: Producer<Widget>[] = []
    const blockProducers: Producer<Block>[] = []

    expectTypeOf(toNodes(widgetProducers, ctx)).resolves.toEqualTypeOf<(Widget | ZoneNode)[]>()
    expectTypeOf(toNodes(blockProducers, ctx)).resolves.toEqualTypeOf<(Block | ZoneNode)[]>()
    expectTypeOf(toZoneNode).returns.resolves.toEqualTypeOf<ZoneNode | undefined>()
  })

  test('leave no zone inside a zone', ({ expectTypeOf }) => {
    // Passing producers that cannot be zones selects the narrow signature, whose
    // result holds no zone — the authoring side of `ZoneNode.slots.content`
    // being `Block[]`. This also pins the overload order: were the wider
    // signature written first, this same call would resolve to it and the
    // assertion below would fail.
    const zoneFree: (Nodeable<Widget> | Resolvable<Widget>)[] = []

    expectTypeOf(toNodes(zoneFree, ctx)).resolves.toEqualTypeOf<Widget[]>()
    expectTypeOf<Nodeable<Widget> | Resolvable<Widget>>().toExtend<Producer<Widget>>()
    expectTypeOf<ZoneBuilder<StatWidget>>().not.toExtend<Nodeable<Widget> | Resolvable<Widget>>()
  })

  test('infer what a zone produces, with no annotation', ({ expectTypeOf }) => {
    // [[0060]] makes this a requirement of the design rather than a nicety: a
    // zone whose produced type is erased cannot satisfy a family-typed slot.
    expectTypeOf(zone('revenue', () => widgets.stat('Revenue', '$1.2M'))).toEqualTypeOf<
      ZoneBuilder<StatWidget>
    >()

    expectTypeOf(zone('orders', () => table([]).setFields([]))).toEqualTypeOf<
      ZoneBuilder<TableNode>
    >()

    // Through several nodes, and through an async callback — a zone fetches,
    // so the async case is the ordinary one.
    expectTypeOf(
      zone('figures', () => [widgets.stat('A', '1'), widgets.stat('B', '2')])
    ).toEqualTypeOf<ZoneBuilder<StatWidget>>()

    expectTypeOf(zone('async', async () => widgets.stat('Revenue', '$1.2M'))).toEqualTypeOf<
      ZoneBuilder<StatWidget>
    >()

    // A container is producible too, which is how a zone wraps a whole band.
    expectTypeOf(zone('band', () => section('Recent'))).toEqualTypeOf<ZoneBuilder<SectionNode>>()
  })

  test('admit a zone wherever its production is admitted', ({ expectTypeOf }) => {
    // The point of [[0060]]: the boundary is transparent to the slot's family.
    expectTypeOf(widgets.group).toBeCallableWith([
      widgets.stat('Orders', '1,204'),
      zone('revenue', () => widgets.stat('Revenue', '$1.2M')),
    ])

    expectTypeOf<ZoneBuilder<StatWidget>>().toExtend<Producer<Widget>>()
    expectTypeOf<ZoneBuilder<StatWidget>>().toExtend<Producer>()
  })

  test('refuse a zone whose production the slot refuses', () => {
    // The other half, and the one that proves the slot kept its family rather
    // than widening to admit any boundary ([[0057]] is not weakened by [[0060]]).
    widgets.group([
      // @ts-expect-error a zone producing a table is not admissible in a Widget slot
      zone('orders', () => table([]).setFields([])),
    ])

    widgets.group([
      // @ts-expect-error nor is one producing a section
      zone('band', () => section('Recent')),
    ])
  })

  test('refuse a zone inside a zone', () => {
    // A zone's callback cannot return another zone, so the rule is the type
    // itself rather than a check something runs.
    zone('outer', () =>
      // @ts-expect-error a zone may not produce a zone
      zone('inner', () => widgets.stat('Revenue', '$1.2M'))
    )
  })

  test('let a narrowed producer stand in for a wider one', ({ expectTypeOf }) => {
    // `Producer<Widget>` flows into a `Producer[]` slot, which is what lets one
    // resolver serve every builder.
    expectTypeOf<Producer<Widget>>().toExtend<Producer>()
    expectTypeOf<Producer>().not.toExtend<Producer<Widget>>()
  })
})
