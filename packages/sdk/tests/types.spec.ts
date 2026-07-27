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
  SectionNode,
  StatWidget,
  TableNode,
  Widget,
  WidgetGroupNode,
} from '@backlit/contract'

import { table } from '../src/builders/table.ts'
import { section } from '../src/builders/section.ts'
import { RESOLVE, RESOLVE_FOR, TO_NODE } from '../src/symbols.ts'
import { widgets } from '../src/builders/widgets/factory.ts'
import { resolveContent, resolveContentFor } from '../src/resolver.ts'
import type { Composable, Nodeable, Resolveable } from '../src/types.ts'

/*
 * These assert on types rather than values, so what proves them is `tsc
 * --noEmit` over this file, not the run. The `@ts-expect-error` cases fail the
 * typecheck if the line they precede ever starts compiling — they are the half
 * that catches a constraint being loosened by accident.
 */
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
    expectTypeOf<WidgetGroupNode['slots']['content']>().toEqualTypeOf<Widget[]>()
  })

  test('leave a section and a view open to any block', ({ expectTypeOf }) => {
    expectTypeOf<SectionNode['slots']['content']>().toEqualTypeOf<Block[]>()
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
    widgets.group([table().setColumns([]).withData([])])

    // @ts-expect-error a section is not a widget either
    widgets.group([section('Revenue')])
  })

  test('accept a bare widget wherever a block goes', ({ expectTypeOf }) => {
    // Case two of the composition: a widget directly beside a table, with no
    // group around it.
    expectTypeOf(section('Revenue').useContent).toBeCallableWith([
      widgets.stat('Orders', '1,204'),
      table().setColumns([]).withData([]),
    ])
  })

  test('require the parts a node cannot render without', () => {
    // @ts-expect-error a section is chrome, so its title is not optional
    section()

    // @ts-expect-error a stat renders neither a naked number nor a bare label
    widgets.stat('Total revenue')
  })
})

test.group('Types | the resolve seam', () => {
  test('make a container Resolveable and a leaf Nodeable', ({ expectTypeOf }) => {
    expectTypeOf(section('Revenue')).toExtend<Resolveable<SectionNode>>()
    expectTypeOf(widgets.group([])).toExtend<Resolveable<WidgetGroupNode>>()
    expectTypeOf(widgets.stat('Orders', '1,204')).toExtend<Nodeable<StatWidget>>()
  })

  test('give a leaf no resolve path and a container no convert path', ({ expectTypeOf }) => {
    expectTypeOf(widgets.stat('Orders', '1,204')).not.toHaveProperty(RESOLVE)
    expectTypeOf(section('Revenue')).not.toHaveProperty(TO_NODE)
  })

  test('return the node each builder is for', ({ expectTypeOf }) => {
    expectTypeOf(section('Revenue')[RESOLVE]).returns.resolves.toEqualTypeOf<SectionNode>()
    expectTypeOf(widgets.group([])[RESOLVE]).returns.resolves.toEqualTypeOf<WidgetGroupNode>()
    expectTypeOf(widgets.stat('Orders', '1,204')[TO_NODE]).returns.toExtend<StatWidget>()
  })

  test('bubble a bare node on a partial, never the container', ({ expectTypeOf }) => {
    // A container emits no chrome on a partial ([[0056]]), so the return is a
    // block — not this container's own node type.
    expectTypeOf(section('Revenue')[RESOLVE_FOR]).returns.resolves.toEqualTypeOf<
      Block | undefined
    >()
  })

  test('keep the family through the walk', ({ expectTypeOf }) => {
    // The walk is generic so a group's slot resolves to `Widget[]` rather than
    // widening to `Block[]` on the way through.
    expectTypeOf(resolveContent<Widget>).returns.resolves.toEqualTypeOf<Widget[]>()
    expectTypeOf(resolveContent<Block>).returns.resolves.toEqualTypeOf<Block[]>()
    expectTypeOf(resolveContentFor).returns.resolves.toEqualTypeOf<Block | undefined>()
  })

  test('let a narrowed composable stand in for a wider one', ({ expectTypeOf }) => {
    // `Composable<Widget>` flows into a `Composable[]` slot, which is what lets
    // one walk serve every container.
    expectTypeOf<Composable<Widget>>().toExtend<Composable>()
    expectTypeOf<Composable>().not.toExtend<Composable<Widget>>()
  })
})
