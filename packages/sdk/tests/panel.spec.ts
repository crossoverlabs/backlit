/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import type { PanelNode } from '@backlit/contract'

import { table } from '../src/builders/table.ts'
import { panel } from '../src/builders/panel.ts'
import { zone } from '../src/builders/zone.ts'
import { section } from '../src/builders/section.ts'
import { RESOLVE, RESOLVE_FOR } from '../src/symbols.ts'
import { ViewContext } from '../src/view_context.ts'

/** The view these builders are resolved under; no zone reads it here. */
const request = { resource: 'orders', view: 'detail' }

test.group('Panel', () => {
  test('emit a panel node with no heading and an empty content slot', async ({ assert }) => {
    const node = await panel([])[RESOLVE](new ViewContext(request))

    assert.deepEqual(node, { kind: 'panel', slots: { content: [] } })
  })

  test('emit the heading and the closing line only when authored', async ({ assert }) => {
    const bare = await panel([])[RESOLVE](new ViewContext(request))

    assert.notProperty(bare, 'header')
    assert.notProperty(bare, 'footer')
  })

  test('emit a heading with everything that reads with the title', async ({ assert }) => {
    const node = await panel([])
      .useHeader('Payout', {
        description: 'Paid every Friday',
        icon: 'payments',
        badge: { label: 'Draft', tone: 'warning' },
      })
      [RESOLVE](new ViewContext(request))

    assert.deepEqual(node.header, {
      title: 'Payout',
      description: 'Paid every Friday',
      icon: 'payments',
      badge: { label: 'Draft', tone: 'warning' },
    })
  })

  test('emit a heading of nothing but a title when that is all there is', async ({ assert }) => {
    const node = await panel([]).useHeader('Payout')[RESOLVE](new ViewContext(request))

    assert.deepEqual(node.header, { title: 'Payout' })
  })

  test('emit the closing line, with an icon only when one was named', async ({ assert }) => {
    const plain = await panel([])
      .useFooter('Rates are estimated')
      [RESOLVE](new ViewContext(request))
    const iconed = await panel([])
      .useFooter('Rates are estimated', { icon: 'info' })
      [RESOLVE](new ViewContext(request))

    assert.deepEqual(plain.footer, { text: 'Rates are estimated' })
    assert.deepEqual(iconed.footer, { text: 'Rates are estimated', icon: 'info' })
  })

  test('refuse a heading with no title to hang anything on', ({ expectTypeOf }) => {
    // The title is the argument and the rest are options on it, so an icon or a
    // badge with nothing to qualify is not writable.
    expectTypeOf(panel([]).useHeader).parameter(0).toEqualTypeOf<string>()
  })

  test('resolve each thing it holds through its own builder', async ({ assert }) => {
    const node = await panel([table().setColumns([]).withData([])])[RESOLVE](
      new ViewContext(request)
    )

    assert.lengthOf(node.slots.content, 1)
    assert.equal(node.slots.content[0]!.kind, 'table')
  })

  test('find nothing for a zone that is not below it', async ({ assert }) => {
    const found = await panel([table().setColumns([]).withData([])])[RESOLVE_FOR](
      new ViewContext(request),
      'orders'
    )

    assert.isUndefined(found)
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    expectTypeOf(await panel([])[RESOLVE](new ViewContext(request))).toExtend<PanelNode>()
  })
})

test.group('Section | heading', () => {
  test('emit no heading for a band that reads as one without a name', async ({ assert }) => {
    const node = await section()[RESOLVE](new ViewContext(request))

    assert.deepEqual(node, { kind: 'section', slots: { content: [] } })
  })

  test('hold a panel, which is how a band gets a surface', async ({ assert }) => {
    const node = await section()
      .useContent([panel([])])
      [RESOLVE](new ViewContext(request))

    assert.equal(node.slots.content[0]!.kind, 'panel')
  })
})

test.group('Section | aside', () => {
  test('leave the second region off entirely when nothing sits beside the band', async ({
    assert,
  }) => {
    const node = await section()
      .useContent([panel([])])
      [RESOLVE](new ViewContext(request))

    assert.notProperty(node.slots, 'aside')
  })

  test('resolve what sits beside the band through its own builder', async ({ assert }) => {
    const node = await section()
      .useContent([table().setColumns([]).withData([])])
      .useAside([panel([])])
      [RESOLVE](new ViewContext(request))

    assert.deepEqual(
      node.slots.content.map((block) => block.kind),
      ['table']
    )
    assert.deepEqual(
      (node.slots.aside ?? []).map((block) => block.kind),
      ['panel']
    )
  })

  test('replace what sits beside the band rather than adding to it', async ({ assert }) => {
    const node = await section()
      .useAside([panel([])])
      .useAside([table().setColumns([]).withData([])])
      [RESOLVE](new ViewContext(request))

    assert.deepEqual(
      (node.slots.aside ?? []).map((block) => block.kind),
      ['table']
    )
  })

  test('find a zone that sits beside the band', async ({ assert }) => {
    const found = await section()
      .useContent([table().setColumns([]).withData([])])
      .useAside([zone('customer', () => table().setColumns([]).withData([]))])
      [RESOLVE_FOR](new ViewContext(request), 'customer')

    assert.equal(found?.kind, 'zone')
    assert.equal(found?.id, 'customer')
  })

  test('register a zone beside the band when another one is asked for', async ({ assert }) => {
    const ctx = new ViewContext(request)

    await section()
      .useAside([zone('customer', () => table().setColumns([]).withData([]))])
      [RESOLVE_FOR](ctx, 'somewhere-else')

    // Registering it is what makes a duplicate id throw on every request rather
    // than only the ones that happen to reach both zones.
    await assert.rejects(() => ctx.register('customer'))
  })
})
