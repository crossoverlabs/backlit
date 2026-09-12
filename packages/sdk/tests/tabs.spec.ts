/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import type { TabsNode } from '@backlit/contract'

import { zone } from '../src/builders/zone.ts'
import { callout } from '../src/builders/callout.ts'
import { tab, tabs } from '../src/builders/tabs.ts'
import { RESOLVE, RESOLVE_FOR } from '../src/symbols.ts'
import { RequestContext } from '../src/request_context.ts'
import { E_TABS_DUPLICATE_TAB, E_TABS_EMPTY, E_TABS_UNKNOWN_INITIAL } from '../src/errors.ts'

/** The view these builders are resolved under; no zone reads it here. */
const request = { kind: 'view' as const, resource: 'issues', name: 'detail' }

test.group('Tabs', () => {
  test('emit a tabs node with its tabs and their content, in order', async ({ assert }) => {
    const node = await tabs([
      tab('overview', 'Overview').setContent([callout('The funnel.')]),
      tab('links', 'Links'),
    ])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'tabs',
      slots: {
        tabs: [
          {
            name: 'overview',
            title: 'Overview',
            slots: { content: [{ kind: 'callout', text: 'The funnel.' }] },
          },
          { name: 'links', title: 'Links', slots: { content: [] } },
        ],
      },
    } satisfies TabsNode)
  })

  test('carry every option of the block and of a tab', async ({ assert }) => {
    const node = await tabs([
      tab('overview', 'Overview').setIcon('insights'),
      tab('recipients', 'Recipients').setCount(3, { tone: 'danger', variant: 'badge' }),
    ])
      .setInitial('recipients')
      .setWidth('full')
      .setDensity('compact')
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'tabs',
      initial: 'recipients',
      width: 'full',
      density: 'compact',
      slots: {
        tabs: [
          { name: 'overview', title: 'Overview', icon: 'insights', slots: { content: [] } },
          {
            name: 'recipients',
            title: 'Recipients',
            count: 3,
            countTone: 'danger',
            countVariant: 'badge',
            slots: { content: [] },
          },
        ],
      },
    } satisfies TabsNode)
  })

  test('carry a count alone as muted text', async ({ assert }) => {
    const node = await tabs([tab('links', 'Links').setCount(12)])[RESOLVE](
      new RequestContext(request)
    )

    assert.deepEqual(node.slots.tabs[0], {
      name: 'links',
      title: 'Links',
      count: 12,
      slots: { content: [] },
    })
  })

  test('bubble a zone from inside a tab on a partial request', async ({ assert }) => {
    const found = await tabs([
      tab('overview', 'Overview').setContent([callout('Static.')]),
      tab('links', 'Links').setContent([zone('top-links', () => callout('Fetched.'))]),
    ])[RESOLVE_FOR](new RequestContext(request), 'top-links')

    assert.equal(found?.kind, 'zone')
    assert.equal(found?.name, 'top-links')
  })

  test('find nothing for a zone no tab holds', async ({ assert }) => {
    const found = await tabs([tab('overview', 'Overview')])[RESOLVE_FOR](
      new RequestContext(request),
      'missing'
    )

    assert.isUndefined(found)
  })

  test('refuse a block with no tab', async ({ assert }) => {
    await assert.rejects(
      () => tabs([])[RESOLVE](new RequestContext(request)),
      E_TABS_EMPTY,
      new E_TABS_EMPTY().message
    )
  })

  test('refuse two tabs with one name', async ({ assert }) => {
    await assert.rejects(
      () => tabs([tab('a', 'A'), tab('a', 'Again')])[RESOLVE](new RequestContext(request)),
      E_TABS_DUPLICATE_TAB,
      new E_TABS_DUPLICATE_TAB(['a']).message
    )
  })

  test('refuse an initial tab the block does not hold', async ({ assert }) => {
    await assert.rejects(
      () =>
        tabs([tab('a', 'A')])
          .setInitial('b')
          [RESOLVE](new RequestContext(request)),
      E_TABS_UNKNOWN_INITIAL,
      new E_TABS_UNKNOWN_INITIAL(['b']).message
    )
  })
})
