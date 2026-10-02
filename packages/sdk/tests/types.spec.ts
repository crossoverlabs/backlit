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
  TableNode,
  ViewNode,
  Widget,
  WidgetGroupNode,
  WidgetNode,
  ZoneNode,
} from '@backlit/contract'

import { table } from '../src/builders/table.ts'
import { group } from '../src/builders/group.ts'
import { section } from '../src/builders/section.ts'
import { RESOLVE, TO_NODE } from '../src/symbols.ts'
import { widgets } from '../src/builders/widgets/factory.ts'
import { widget } from '../src/builders/widgets/widget.ts'
import { onePointChart } from './helpers.ts'
import { embed, type EmbedBuilder } from '../src/builders/embed.ts'
import { defineResource } from '../src/resource.ts'
import { toNodes } from '../src/utils.ts'
import { RequestContext } from '../src/request_context.ts'
import type { Nodeable, Producer, Resolvable } from '../src/types.ts'

/*
 * These assert on types rather than values, so what proves them is `tsc
 * --noEmit` over this file, not the run. The `@ts-expect-error` cases fail the
 * typecheck if the line they precede ever starts compiling — they are the half
 * that catches a constraint being loosened by accident.
 */
const ctx = new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'overview' })

/** The smallest widget: a title over a spark area chart with one point. */
const figure = (label: string) => widget().setTitle(label).setChart(onePointChart())

/** The resource the zones below are defined on. */
const orders = defineResource('orders', [])

test.group('Types | the block family', () => {
  test('reach Block through the one widget kind', ({ expectTypeOf }) => {
    // The widget is one member of `Blocks` ([[0172]]), which is how it lands
    // in every content slot.
    expectTypeOf<'widget'>().toExtend<keyof Blocks>()
    expectTypeOf<WidgetNode>().toExtend<Block>()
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

  test('let a zone hold another zone, and keep a zone out of the blocks', ({ expectTypeOf }) => {
    // A zone can embed another zone ([[0208]]), so its slot admits one. A zone
    // is still a boundary and not a block: it is absent from the Blocks
    // registry ([[0061]]).
    expectTypeOf<ZoneNode['slots']['content']>().toEqualTypeOf<(Block | ZoneNode)[]>()
    expectTypeOf<ZoneNode>().not.toExtend<Block>()
    expectTypeOf<'zone'>().not.toExtend<keyof Blocks>()
  })

  test('give a widget no slot at all', ({ expectTypeOf }) => {
    // A slot would make the stat a container ([[0055]]). Its absence is the
    // structural guarantee.
    expectTypeOf<WidgetNode>().not.toHaveProperty('slots')
  })
})

test.group('Types | composition', () => {
  test('accept a widget in a widget group', ({ expectTypeOf }) => {
    expectTypeOf(widgets.group).toBeCallableWith([figure('Orders')])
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
      figure('Orders'),
      table([]).setFields([]),
    ])
  })

  test('accept different block kinds and nesting in a generic group', ({ expectTypeOf }) => {
    expectTypeOf(group).toBeCallableWith([
      figure('Orders'),
      table([]).setFields([]),
      section('Revenue'),
      group([]),
    ])
  })

  test('take a section with no heading, for a band that reads as one', ({ expectTypeOf }) => {
    expectTypeOf(section).toBeCallableWith()
  })

  test('require the parts a node cannot render without', () => {
    // @ts-expect-error a stat formats nothing without its field
    widget().setStat({ value: 1 })
  })
})

test.group('Types | the resolve seam', () => {
  test('make a container Resolvable and a leaf Nodeable', ({ expectTypeOf }) => {
    expectTypeOf(section('Revenue')).toExtend<Resolvable<SectionNode>>()
    expectTypeOf(group([])).toExtend<Resolvable<GroupNode>>()
    expectTypeOf(widgets.group([])).toExtend<Resolvable<WidgetGroupNode>>()
    expectTypeOf(figure('Orders')).toExtend<Nodeable<WidgetNode>>()
  })

  test('give a leaf no resolve path and a container no convert path', ({ expectTypeOf }) => {
    expectTypeOf(figure('Orders')).not.toHaveProperty(RESOLVE)
    expectTypeOf(section('Revenue')).not.toHaveProperty(TO_NODE)
  })

  test('return the node each builder is for', ({ expectTypeOf }) => {
    expectTypeOf(section('Revenue')[RESOLVE]).returns.resolves.toEqualTypeOf<SectionNode>()
    expectTypeOf(group([])[RESOLVE]).returns.resolves.toEqualTypeOf<GroupNode>()
    expectTypeOf(widgets.group([])[RESOLVE]).returns.resolves.toEqualTypeOf<WidgetGroupNode>()
    expectTypeOf(figure('Orders')[TO_NODE]).returns.toExtend<WidgetNode>()
  })

  test('keep the family while resolving', ({ expectTypeOf }) => {
    // Resolving is generic, so a group's slot comes back as the widget family
    // rather than widening to `Block` on the way through — plus the zone a slot
    // accepts alongside its own nodes.
    const widgetProducers: Producer<Widget>[] = []
    const blockProducers: Producer<Block>[] = []

    expectTypeOf(toNodes(widgetProducers, ctx)).resolves.toEqualTypeOf<(Widget | ZoneNode)[]>()
    expectTypeOf(toNodes(blockProducers, ctx)).resolves.toEqualTypeOf<(Block | ZoneNode)[]>()
  })

  test('pick the zone-free signature for producers that embed no zone', ({ expectTypeOf }) => {
    // Passing producers that cannot be embedded zones selects the narrow
    // signature, whose result holds no zone. This also pins the overload
    // order: were the wider signature written first, this same call would
    // resolve to it and the assertion below would fail.
    const zoneFree: (Nodeable<Widget> | Resolvable<Widget>)[] = []

    expectTypeOf(toNodes(zoneFree, ctx)).resolves.toEqualTypeOf<Widget[]>()
    expectTypeOf<Nodeable<Widget> | Resolvable<Widget>>().toExtend<Producer<Widget>>()
    expectTypeOf<EmbedBuilder<WidgetNode>>().not.toExtend<Nodeable<Widget> | Resolvable<Widget>>()
  })

  test('infer what a zone produces, with no annotation', ({ expectTypeOf }) => {
    // [[0060]] makes this a requirement of the design rather than a nicety: a
    // zone whose produced type is erased cannot satisfy a family-typed slot.
    expectTypeOf(embed(orders.zone('revenue').use(() => figure('Revenue')))).toEqualTypeOf<
      EmbedBuilder<WidgetNode>
    >()

    expectTypeOf(embed(orders.zone('table').use(() => table([]).setFields([])))).toEqualTypeOf<
      EmbedBuilder<TableNode>
    >()

    // Through several nodes, and through an async resolver — a zone fetches,
    // so the async case is the ordinary one.
    expectTypeOf(embed(orders.zone('figures').use(() => [figure('A'), figure('B')]))).toEqualTypeOf<
      EmbedBuilder<WidgetNode>
    >()

    expectTypeOf(embed(orders.zone('async').use(async () => figure('Revenue')))).toEqualTypeOf<
      EmbedBuilder<WidgetNode>
    >()

    // A container is producible too, which is how a zone wraps a whole band.
    expectTypeOf(embed(orders.zone('band').use(() => section('Recent')))).toEqualTypeOf<
      EmbedBuilder<SectionNode>
    >()
  })

  test('admit an embedded zone wherever its production is admitted', ({ expectTypeOf }) => {
    // The point of [[0060]]: the boundary is transparent to the slot's family.
    expectTypeOf(widgets.group).toBeCallableWith([
      figure('Orders'),
      embed(orders.zone('admitted').use(() => figure('Revenue'))),
    ])

    expectTypeOf<EmbedBuilder<WidgetNode>>().toExtend<Producer<Widget>>()
    expectTypeOf<EmbedBuilder<WidgetNode>>().toExtend<Producer>()
    expectTypeOf<EmbedBuilder<WidgetNode, { total: number }>>().toExtend<Producer<Widget>>()
  })

  test('refuse an embedded zone whose production the slot refuses', () => {
    // The other half, and the one that proves the slot kept its family rather
    // than widening to admit any boundary ([[0057]] is not weakened by [[0060]]).
    widgets.group([
      // @ts-expect-error a zone producing a table is not admissible in a Widget slot
      embed(orders.zone('refused-table').use(() => table([]).setFields([]))),
    ])

    widgets.group([
      // @ts-expect-error nor is one producing a section
      embed(orders.zone('refused-band').use(() => section('Recent'))),
    ])
  })

  test('let a zone embed another zone', ({ expectTypeOf }) => {
    const inner = orders.zone('inner').use(() => figure('Revenue'))

    expectTypeOf(embed(orders.zone('outer').use(() => embed(inner)))).toEqualTypeOf<
      EmbedBuilder<WidgetNode>
    >()
  })

  test('take the args and the initial data the zone declares', () => {
    const list = orders
      .zone('list', ['project'])
      .use((_ctx, _zone, initial?: { title: string }) => figure(initial?.title ?? 'List'))
    const plain = orders.zone('plain').use(() => figure('Plain'))

    embed(list, ['7']).withInitialData({ title: 'From the host' })
    embed(plain)

    // @ts-expect-error a zone with params needs its args
    embed(list)
    // @ts-expect-error extra arguments do not match declared parameters
    embed(list, ['7', '8'])
    // @ts-expect-error the initial data has the shape the resolver declares
    embed(list, ['7']).withInitialData({ name: 'x' })
  })

  test('let a narrowed producer stand in for a wider one', ({ expectTypeOf }) => {
    // `Producer<Widget>` flows into a `Producer[]` slot, which is what lets one
    // resolver serve every builder.
    expectTypeOf<Producer<Widget>>().toExtend<Producer>()
    expectTypeOf<Producer>().not.toExtend<Producer<Widget>>()
  })
})
