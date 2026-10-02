/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { view } from '../src/builders/view.ts'
import { embed } from '../src/builders/embed.ts'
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

test.group('State registration | zone ID collisions', () => {
  test('refuse a zone ID named after a paginator field of the view scope', ({ assert }) => {
    const ctx = new RequestContext(request)
    ctx.reserveStateFields(
      view('list', { paginator: definePaginator({ perPage: 10, param: 'queue' }) }).state
    )

    assert.throws(
      () => ctx.register('queue', [definePaginator({ perPage: 10 })]),
      'The name "queue" is a zone ID and a view-scope state field under the "p" keyword. Rename one of the two.'
    )
  })

  test('refuse a zone ID named after a sorter field of the view scope', ({ assert }) => {
    const ctx = new RequestContext(request)
    ctx.reserveStateFields(
      view('list', {
        sorter: defineSorter({ columns: [fields.date('created')], param: 'queue' }),
      }).state
    )

    assert.throws(
      () => ctx.register('queue', [defineSorter({ columns: [fields.date('created')] })]),
      'The name "queue" is a zone ID and a view-scope state field under the "s" keyword. Rename one of the two.'
    )
  })
})

test.group('State registration | zone scope through a view', () => {
  test('resolve a zone-scope sorter and paginator with search values', async ({ assert }) => {
    const reports = defineResource('reports', [])
    let parsed:
      { sorter: { values: SorterState }; paginator: { values: PaginatorState } } | undefined

    const queue = reports
      .zone('queue', {
        sorter: defineSorter({ columns: [fields.date('created')] }),
        paginator: definePaginator({ perPage: 10 }),
      })
      .use((zoneCtx, zone) => {
        parsed = zoneCtx.parse(zone)

        return table([])
          .setFields([fields.number('id')])
          .setSorter(zone.state.sorter)
          .setPaginator(zone.state.paginator, { total: 40 })
      })

    const definition = reports.view('overview').use(() => [embed(queue)])

    const response = await definition.resolve(
      new RequestContext({
        ...request,
        resource: 'reports',
        name: 'overview',
        search: { s: { reports_queue: { by: '-created' } }, p: { reports_queue: { page: '3' } } },
      })
    )

    assert.deepEqual(parsed, {
      sorter: { values: [{ column: 'created', direction: 'desc' }] },
      paginator: { values: { page: 3, perPage: 10 } },
    })

    const address = { kind: 'zone', resource: 'reports', name: 'queue' }

    assert.deepEqual(response, {
      kind: 'success',
      status: 200,
      node: {
        kind: 'view',
        resource: 'reports',
        name: 'overview',
        slots: {
          content: [
            {
              kind: 'zone',
              id: 'reports_queue',
              resource: 'reports',
              name: 'queue',
              slots: {
                content: [
                  {
                    kind: 'table',
                    fields: [{ kind: 'number', name: 'id', label: '' }],
                    data: [],
                    sorting: {
                      address,
                      zone: 'reports_queue',
                      keyword: 's',
                      definesResult: true,
                      dependsOnResult: false,
                      param: 'by',
                      columns: ['created'],
                    },
                    pagination: {
                      address,
                      zone: 'reports_queue',
                      keyword: 'p',
                      definesResult: false,
                      dependsOnResult: true,
                      param: 'page',
                      perPage: 10,
                      total: 40,
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    })
  })
})
