/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { TableNode, ZoneNode } from '@backlit/contract'

import { view } from '../src/builders/view.ts'
import { zone } from '../src/builders/zone.ts'
import { table } from '../src/builders/table.ts'
import { APPLY, KEYWORD, PARSE } from '../src/symbols.ts'
import { defineSorter } from '../src/sorter.ts'
import { defineResource } from '../src/resource.ts'
import { definePaginator } from '../src/paginator.ts'
import { fields } from '../src/builders/fields/main.ts'
import { RequestContext } from '../src/request_context.ts'
import type { PaginatorState, SorterState, StateAtomContract } from '../src/types.ts'

/** The view these registrations run under; no zone reads it here. */
const request = { kind: 'view' as const, resource: 'orders', name: 'list' }

/**
 * An extension-style atom that claims the paginator's keyword with the
 * opposite flags — what the keyword-conflict check exists to refuse.
 */
const cursor: StateAtomContract = {
  [KEYWORD]: 'p',
  definesResult: true,
  dependsOnResult: false,
  fieldNames: () => ['cursor'],
  [PARSE]: () => [],
  [APPLY]: undefined,
}

test.group('State registration | duplicate fields', () => {
  test('refuse two atoms of one kind sharing a field name in the view scope', ({ assert }) => {
    const owner = view('list', {
      orders: definePaginator({ perPage: 10 }),
      customers: definePaginator({ perPage: 20 }),
    })

    assert.throws(
      () => new RequestContext(request).reserveStateFields(owner.state),
      'Duplicate state field "page" under the "p" keyword in one scope. Rename one atom through its options.'
    )
  })

  test('allow the pair when the second definition renames', ({ assert }) => {
    const owner = view('list', {
      orders: definePaginator({ perPage: 10 }),
      customers: definePaginator({ perPage: 20, param: 'customers_page' }),
    })

    assert.doesNotThrow(() => new RequestContext(request).reserveStateFields(owner.state))
  })

  test('refuse the same collision between two sorters', ({ assert }) => {
    const owner = view('list', {
      orders: defineSorter({ columns: [fields.date('created')] }),
      customers: defineSorter({ columns: [fields.text('name')] }),
    })

    assert.throws(
      () => new RequestContext(request).reserveStateFields(owner.state),
      'Duplicate state field "by" under the "s" keyword in one scope. Rename one atom through its options.'
    )
  })

  test('refuse the collision inside one zone', ({ assert }) => {
    assert.throws(
      () =>
        new RequestContext(request).register('queue', [
          definePaginator({ perPage: 10 }),
          definePaginator({ perPage: 20 }),
        ]),
      'Duplicate state field "page" under the "p" keyword in one scope. Rename one atom through its options.'
    )
  })

  test('keep two zones independent: one field name each is no collision', ({ assert }) => {
    const ctx = new RequestContext(request)

    assert.doesNotThrow(() => {
      ctx.register('queue', [definePaginator({ perPage: 10 })])
      ctx.register('archive', [definePaginator({ perPage: 10 })])
    })
  })
})

test.group('State registration | keyword conflicts', () => {
  test('refuse two kinds under one keyword with different flags', ({ assert }) => {
    const owner = view('list', {
      paginator: definePaginator({ perPage: 10 }),
      cursor,
    })

    assert.throws(
      () => new RequestContext(request).reserveStateFields(owner.state),
      'Two atom kinds under the "p" keyword declare different result flags. Give each kind its own keyword.'
    )
  })

  test('refuse the conflict across the view and a zone', ({ assert }) => {
    const ctx = new RequestContext(request)
    ctx.reserveStateFields(view('list', { paginator: definePaginator({ perPage: 10 }) }).state)

    assert.throws(
      () => ctx.register('queue', [cursor]),
      'Two atom kinds under the "p" keyword declare different result flags. Give each kind its own keyword.'
    )
  })
})

test.group('State registration | zone name collisions', () => {
  test('refuse a zone named after a paginator field of the view scope', ({ assert }) => {
    const ctx = new RequestContext(request)
    ctx.reserveStateFields(
      view('list', { paginator: definePaginator({ perPage: 10, param: 'queue' }) }).state
    )

    assert.throws(
      () => ctx.register('queue', [definePaginator({ perPage: 10 })]),
      'The name "queue" is a zone and a view-scope state field under the "p" keyword. Rename one of the two.'
    )
  })

  test('refuse a zone named after a sorter field of the view scope', ({ assert }) => {
    const ctx = new RequestContext(request)
    ctx.reserveStateFields(
      view('list', {
        sorter: defineSorter({ columns: [fields.date('created')], param: 'queue' }),
      }).state
    )

    assert.throws(
      () => ctx.register('queue', [defineSorter({ columns: [fields.date('created')] })]),
      'The name "queue" is a zone and a view-scope state field under the "s" keyword. Rename one of the two.'
    )
  })
})

test.group('State registration | zone scope through a view', () => {
  test('resolve a zone-scope sorter and paginator with search values', async ({ assert }) => {
    const reports = defineResource('reports', [])
    let parsed:
      { sorter: { values: SorterState }; paginator: { values: PaginatorState } } | undefined

    const definition = reports.view('overview').use(() => [
      zone(
        'queue',
        {
          sorter: defineSorter({ columns: [fields.date('created')] }),
          paginator: definePaginator({ perPage: 10 }),
        },
        (zoneCtx, queue) => {
          parsed = zoneCtx.parse(queue)

          return table([])
            .setFields([fields.number('id')])
            .setSorter(queue.state.sorter)
            .setPaginator(queue.state.paginator, { total: 40 })
        }
      ),
    ])

    const response = await definition.resolve(
      new RequestContext({
        ...request,
        resource: 'reports',
        name: 'overview',
        search: { s: { queue: { by: '-created' } }, p: { queue: { page: '3' } } },
      })
    )

    assert.deepEqual(parsed, {
      sorter: { values: [{ column: 'created', direction: 'desc' }] },
      paginator: { values: { page: 3, perPage: 10 } },
    })

    assert.equal(response.kind, 'success')
    const viewNode = (response as { node: { slots: { content: ZoneNode[] } } }).node
    const [zoneNode] = viewNode.slots.content
    const [tableNode] = zoneNode!.slots.content as TableNode[]

    assert.deepEqual(tableNode!.sorting, {
      resource: 'reports',
      view: 'overview',
      zone: 'queue',
      keyword: 's',
      definesResult: true,
      dependsOnResult: false,
      param: 'by',
      columns: ['created'],
    })
    assert.deepEqual(tableNode!.pagination, {
      resource: 'reports',
      view: 'overview',
      zone: 'queue',
      keyword: 'p',
      definesResult: false,
      dependsOnResult: true,
      param: 'page',
      perPage: 10,
      total: 40,
    })
  })
})
