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
import { linkTo } from '../src/builders/link_target.ts'
import { RESOLVE, RESOLVE_FOR } from '../src/symbols.ts'
import { RequestContext } from '../src/request_context.ts'
import { captureConsoleWarn, ORG_DETAIL } from './helpers.ts'

/** The view these builders are resolved under; no zone reads it here. */
const request = { kind: 'view' as const, resource: 'orders', name: 'detail' }

test.group('Panel', () => {
  test('emit a panel node with no heading and an empty content slot', async ({ assert }) => {
    const node = await panel([])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, { kind: 'panel', slots: { content: [] } })
  })

  test('emit the metadata only when authored', async ({ assert }) => {
    const bare = await panel([])[RESOLVE](new RequestContext(request))

    assert.notProperty(bare, 'title')
    assert.notProperty(bare, 'badge')
    assert.notProperty(bare, 'footnote')
  })

  test('emit the metadata flat, each value with its companion icon', async ({ assert }) => {
    const node = await panel([])
      .setTitle('Payout', { icon: 'payments' })
      .setDescription('Paid every Friday')
      .setBadge('Draft', { tone: 'warning' })
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'panel',
      title: 'Payout',
      titleIcon: 'payments',
      description: 'Paid every Friday',
      badge: 'Draft',
      badgeTone: 'warning',
      slots: { content: [] },
    })
  })

  test('emit nothing but a title when that is all there is', async ({ assert }) => {
    const node = await panel([]).setTitle('Payout')[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, { kind: 'panel', title: 'Payout', slots: { content: [] } })
  })

  test('emit the footnote, with an icon only when one was named', async ({ assert }) => {
    const plain = await panel([])
      .setFootnote('Rates are estimated')
      [RESOLVE](new RequestContext(request))
    const iconed = await panel([])
      .setFootnote('Rates are estimated', { icon: 'info' })
      [RESOLVE](new RequestContext(request))

    assert.equal(plain.footnote, 'Rates are estimated')
    assert.notProperty(plain, 'footnoteIcon')
    assert.equal(iconed.footnote, 'Rates are estimated')
    assert.equal(iconed.footnoteIcon, 'info')
  })

  test('resolve each thing it holds through its own builder', async ({ assert }) => {
    const node = await panel([table([]).setFields([])])[RESOLVE](
      new RequestContext(request)
    )

    assert.lengthOf(node.slots.content, 1)
    assert.equal(node.slots.content[0]!.kind, 'table')
  })

  test('find nothing for a zone that is not below it', async ({ assert }) => {
    const found = await panel([table([]).setFields([])])[RESOLVE_FOR](
      new RequestContext(request),
      'orders'
    )

    assert.isUndefined(found)
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    expectTypeOf(await panel([])[RESOLVE](new RequestContext(request))).toExtend<PanelNode>()
  })
})

test.group('Panel | actions', () => {
  test('emit each action as one complete target', async ({ assert }) => {
    const node = await panel([])
      .setActions([linkTo(() => ORG_DETAIL, ['7'], { text: 'Edit org', icon: 'pencil' })])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node.actions, [
      {
        kind: 'link',
        resource: 'orgs',
        view: 'detail',
        args: ['7'],
        text: 'Edit org',
        icon: 'pencil',
      },
    ])
  })

  test('carry the surface a target opens in', async ({ assert }) => {
    const node = await panel([])
      .setActions([linkTo(() => ORG_DETAIL, ['7'], { text: 'Edit org', mode: 'drawer' })])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node.actions, [
      {
        kind: 'link',
        resource: 'orgs',
        view: 'detail',
        mode: 'drawer',
        args: ['7'],
        text: 'Edit org',
      },
    ])
  })

  test('report and drop an entry with nothing to show', async ({ assert }) => {
    let resolving: Promise<PanelNode>

    const warnings = captureConsoleWarn(() => {
      resolving = panel([])
        .setActions([linkTo(() => ORG_DETAIL, ['7'])])
        [RESOLVE](new RequestContext(request))
    })

    assert.notProperty(await resolving!, 'actions')
    assert.match(warnings[0]!, /no text and no icon/)
  })
})

test.group('Section | heading', () => {
  test('emit no heading for a band that reads as one without a name', async ({ assert }) => {
    const node = await section()[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, { kind: 'section', slots: { content: [] } })
  })

  test('hold a panel, which is how a band gets a surface', async ({ assert }) => {
    const node = await section()
      .setContent([panel([])])
      [RESOLVE](new RequestContext(request))

    assert.equal(node.slots.content[0]!.kind, 'panel')
  })

  test('emit each action as one complete target', async ({ assert }) => {
    const node = await section('Orgs')
      .setActions([linkTo(() => ORG_DETAIL, ['7'], { text: 'Edit org' })])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node.actions, [
      { kind: 'link', resource: 'orgs', view: 'detail', args: ['7'], text: 'Edit org' },
    ])
  })
})

test.group('Section | aside', () => {
  test('leave the second region off entirely when nothing sits beside the band', async ({
    assert,
  }) => {
    const node = await section()
      .setContent([panel([])])
      [RESOLVE](new RequestContext(request))

    assert.notProperty(node.slots, 'aside')
  })

  test('resolve what sits beside the band through its own builder', async ({ assert }) => {
    const node = await section()
      .setContent([table([]).setFields([])])
      .setAside([panel([])])
      [RESOLVE](new RequestContext(request))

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
      .setAside([panel([])])
      .setAside([table([]).setFields([])])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(
      (node.slots.aside ?? []).map((block) => block.kind),
      ['table']
    )
  })

  test('find a zone that sits beside the band', async ({ assert }) => {
    const found = await section()
      .setContent([table([]).setFields([])])
      .setAside([zone('customer', () => table([]).setFields([]))])
      [RESOLVE_FOR](new RequestContext(request), 'customer')

    assert.equal(found?.kind, 'zone')
    assert.equal(found?.name, 'customer')
  })

  test('register a zone beside the band when another one is asked for', async ({ assert }) => {
    const ctx = new RequestContext(request)

    await section()
      .setAside([zone('customer', () => table([]).setFields([]))])
      [RESOLVE_FOR](ctx, 'somewhere-else')

    // Registering it is what makes a duplicate id throw on every request rather
    // than only the ones that happen to reach both zones.
    await assert.rejects(() => ctx.register('customer'))
  })
})
