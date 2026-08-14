/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { nodeOfKind, viewContext, zoneContext } from './helpers.ts'

import { zone } from '../src/builders/zone.ts'
import { fields } from '../src/builders/fields/main.ts'
import { table } from '../src/builders/table.ts'
import { section } from '../src/builders/section.ts'
import { widgets } from '../src/builders/widgets/factory.ts'
import { defineResource } from '../src/resource.ts'
import { RESOLVE, RESOLVE_FOR } from '../src/symbols.ts'
import { E_DUPLICATE_ZONE } from '../src/errors.ts'
import { RequestContext } from '../src/request_context.ts'
import type { ValidZoneResponse } from '../src/types.ts'

/** The view these zones are resolved under; each stamps itself with it. */
const request = { kind: 'view' as const, resource: 'orders', name: 'overview' }

/** A stat builder with a spy on whether its zone's callback ever ran. */
function countingZone(id: string, label = id) {
  const calls = { count: 0 }
  const builder = zone(id, () => {
    calls.count += 1
    return widgets.stat(label, '1')
  })
  return { builder, calls }
}

test.group('Zone', () => {
  test('emit a zone node carrying its name and what the callback produced', async ({ assert }) => {
    const node = await zone('revenue', () => widgets.stat('Revenue', '$1.2M'))[RESOLVE](
      new RequestContext(request)
    )

    assert.deepEqual(node, {
      kind: 'zone',
      name: 'revenue',
      resource: 'orders',
      view: 'overview',
      slots: { content: [{ kind: 'stat', title: 'Revenue', value: '$1.2M' }] },
    })
  })

  test('stamp itself with the view it was resolved under', async ({ assert }) => {
    // A zone id is unique only within its view, so the triple is what makes the
    // node addressable on its own ([[0061]]). The author never writes these.
    const node = await zone('revenue', () => widgets.stat('Revenue', '$1'))[RESOLVE](
      new RequestContext({ kind: 'view' as const, resource: 'customers', name: 'dashboard' })
    )

    assert.equal(node.resource, 'customers')
    assert.equal(node.view, 'dashboard')
    assert.equal(node.name, 'revenue')
  })

  test('accept one node or several from the callback', async ({ assert }) => {
    const single = await zone('a', () => widgets.stat('A', '1'))[RESOLVE](
      new RequestContext(request)
    )
    const several = await zone('b', () => [widgets.stat('A', '1'), widgets.stat('B', '2')])[
      RESOLVE
    ](new RequestContext(request))

    assert.lengthOf(single.slots.content, 1)
    assert.lengthOf(several.slots.content, 2)
  })

  test('await an async callback, which is the ordinary case', async ({ assert }) => {
    const node = await zone('revenue', async () => {
      await Promise.resolve()
      return widgets.stat('Revenue', '$1.2M')
    })[RESOLVE](new RequestContext(request))

    assert.equal(node.slots.content[0]!.kind, 'stat')
  })

  test('sit in an authored slot and resolve in place', async ({ assert }) => {
    const node = await section('Overview')
      .setContent([zone('revenue', () => widgets.stat('Revenue', '$1.2M'))])
      [RESOLVE](new RequestContext(request))

    const boundary = nodeOfKind(node.slots.content[0], 'zone')
    assert.equal(boundary.name, 'revenue')
  })

  test('sit in a family-typed slot beside a bare member', async ({ assert }) => {
    const node = await widgets
      .group([widgets.stat('Orders', '12'), zone('revenue', () => widgets.stat('Revenue', '$1'))])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(
      node.slots.content.map((child) => child.kind),
      ['stat', 'zone']
    )
  })
})

test.group('Zone | a partial request', () => {
  test('return the bare zone, with no chrome around it', async ({ assert }) => {
    const found = await section('Overview')
      .setContent([zone('revenue', () => widgets.stat('Revenue', '$1.2M'))])
      [RESOLVE_FOR](new RequestContext(request), 'revenue')

    // The section is already on screen, so it emits nothing of its own ([[0056]]).
    assert.equal(found?.kind, 'zone')
    assert.equal(found?.name, 'revenue')
  })

  test('find a zone however deep it sits', async ({ assert }) => {
    // Depth costs nothing: the same walk reaches a zone four containers down
    // ([[0056]]), so moving one never changes what addresses it.
    const deep = section('One').setContent([
      section('Two').setContent([
        section('Three').setContent([
          section('Four').setContent([zone('revenue', () => widgets.stat('Revenue', '$1'))]),
        ]),
      ]),
    ])

    const found = await deep[RESOLVE_FOR](new RequestContext(request), 'revenue')

    assert.equal(found?.name, 'revenue')
  })

  test('never touch the callback of a zone it skips', async ({ assert }) => {
    // The claim [[0056]] rests on: the cost of a partial is composition plus one
    // callback. If a skipped zone produced, a partial would cost the whole view.
    const target = countingZone('revenue')
    const other = countingZone('orders')

    await section('Overview')
      .setContent([target.builder, other.builder])
      [RESOLVE_FOR](new RequestContext(request), 'revenue')

    assert.equal(target.calls.count, 1)
    assert.equal(other.calls.count, 0)
  })

  test('run every callback on a whole-view request', async ({ assert }) => {
    const target = countingZone('revenue')
    const other = countingZone('orders')

    await section('Overview')
      .setContent([target.builder, other.builder])
      [RESOLVE](new RequestContext(request))

    assert.equal(target.calls.count, 1)
    assert.equal(other.calls.count, 1)
  })

  test('find nothing for an id no zone carries', async ({ assert }) => {
    const found = await section('Overview')
      .setContent([zone('revenue', () => widgets.stat('Revenue', '$1'))])
      [RESOLVE_FOR](new RequestContext(request), 'missing')

    assert.isUndefined(found)
  })

  test('skip a leaf rather than converting it', async ({ assert }) => {
    // A table holds no nodes, so it can hold no zone. Nothing is built only to
    // be discarded — the table's remapping never runs on this path.
    let remapped = false
    const rows = new Proxy([{ id: 1 }] as Record<string, unknown>[], {
      get(target, key, receiver) {
        remapped = true
        return Reflect.get(target, key, receiver)
      },
    })

    await section('Overview')
      .setContent([
        table()
          .setFields([fields.number('id')])
          .withData(rows),
      ])
      [RESOLVE_FOR](new RequestContext(request), 'revenue')

    assert.isFalse(remapped)
  })
})

test.group('Zone | a duplicate id', () => {
  test('throw on a whole-view request', async ({ assert }) => {
    const view = section('Overview').setContent([
      zone('revenue', () => widgets.stat('A', '1')),
      zone('revenue', () => widgets.stat('B', '2')),
    ])

    await assert.rejects(
      () => view[RESOLVE](new RequestContext(request)),
      E_DUPLICATE_ZONE,
      'Duplicate zone "revenue" in one view. A zone name must be unique within its view.'
    )
  })

  test('throw on a partial request that reaches neither', async ({ assert }) => {
    // [[0056]]: every zone registers its id, skipped ones included, so a
    // duplicate is an error that appears on all requests rather than some.
    const view = section('Overview').setContent([
      zone('revenue', () => widgets.stat('A', '1')),
      zone('revenue', () => widgets.stat('B', '2')),
    ])

    await assert.rejects(
      () => view[RESOLVE_FOR](new RequestContext(request), 'something-else'),
      E_DUPLICATE_ZONE
    )
  })

  test('allow the same id in two different views', async ({ assert }) => {
    const one = section('One').setContent([zone('revenue', () => widgets.stat('A', '1'))])
    const two = section('Two').setContent([zone('revenue', () => widgets.stat('B', '2'))])

    // A separate walk each time, which is what a per-request registry means.
    const first = await one[RESOLVE](new RequestContext(request))
    const second = await two[RESOLVE](new RequestContext(request))

    assert.lengthOf(first.slots.content, 1)
    assert.lengthOf(second.slots.content, 1)
  })
})

test.group('Zone | through a view', () => {
  function overview() {
    const orders = defineResource('orders', [fields.number('id')])
    const calls = { composition: 0, revenue: 0, queue: 0 }

    const view = orders.view('overview', () => {
      calls.composition += 1
      return section('Last 30 days').setContent([
        zone('revenue', () => {
          calls.revenue += 1
          return widgets.stat('Revenue', '$1.2M')
        }),
        zone('queue', () => {
          calls.queue += 1
          return table()
            .setFields([fields.number('id')])
            .withData([])
        }),
      ])
    })

    return { view, calls }
  }

  test('resolve the whole view with every zone in place', async ({ assert }) => {
    const { view, calls } = overview()
    const response = await view.resolve(viewContext(view))

    if (response.kind !== 'success') {
      throw new Error(`Expected a success response, got "${response.kind}"`)
    }

    const node = response.node

    const band = nodeOfKind(node.slots.content[0], 'section')
    assert.deepEqual(
      band.slots.content.map((child) => child.kind),
      ['zone', 'zone']
    )
    assert.deepEqual(calls, { composition: 1, revenue: 1, queue: 1 })
  })

  test('resolve one zone and skip the rest', async ({ assert }) => {
    const { view, calls } = overview()
    const response = await view.resolveZone(zoneContext(view), 'revenue')

    if (response.kind !== 'success') {
      throw new Error(`Expected a success response, got "${response.kind}"`)
    }

    const found = response.node
    assert.equal(found.name, 'revenue')
    assert.equal(found.slots.content[0]!.kind, 'stat')

    // Composition ran, one callback ran, the other did not ([[0056]]).
    assert.deepEqual(calls, { composition: 1, revenue: 1, queue: 0 })
  })

  test('return an error for a zone the view does not contain', async ({ assert }) => {
    const { view, calls } = overview()

    assert.deepEqual(await view.resolveZone(zoneContext(view), 'missing'), {
      kind: 'error',
      status: 404,
      code: 'E_ZONE_NOT_FOUND',
    })
    assert.deepEqual(calls, { composition: 1, revenue: 0, queue: 0 })
  })

  test('emit a node assignable to the contract type', async ({ expectTypeOf }) => {
    const { view } = overview()

    expectTypeOf(
      await view.resolveZone(zoneContext(view), 'revenue')
    ).toEqualTypeOf<ValidZoneResponse>()
  })
})
