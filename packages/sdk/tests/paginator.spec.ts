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
import { zone } from '../src/builders/zone.ts'
import { table } from '../src/builders/table.ts'
import { KEYWORD, PARSE } from '../src/symbols.ts'
import { RequestContext } from '../src/request_context.ts'
import { definePaginator, Paginator } from '../src/paginator.ts'

/** The view these builders are resolved under; no zone reads it here. */
const request = { kind: 'view' as const, resource: 'orders', name: 'list' }

test.group('Paginator', () => {
  test('reserve the frozen keyword and declare its field', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })

    assert.instanceOf(paginator, Paginator)
    assert.equal(paginator[KEYWORD], 'p')
    assert.deepEqual(paginator.fieldNames(), ['page'])
  })

  test('rename the field, never the keyword', ({ assert }) => {
    const paginator = definePaginator({ perPage: 20, param: 'customers_page' })

    assert.equal(paginator[KEYWORD], 'p')
    assert.deepEqual(paginator.fieldNames(), ['customers_page'])
  })

  test('refuse a field name outside the URL alphabet')
    .with(['a[b]', 'a.b', 'a b', ''])
    .run(({ assert }, param) => {
      assert.throws(
        () => definePaginator({ perPage: 50, param }),
        `Invalid state field name "${param}". Use letters, digits, "_" and "-" only.`
      )
    })

  test('parse the page number with the configured page size', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })

    assert.deepEqual(paginator[PARSE]({ page: '3' }), { page: 3, perPage: 50 })
  })

  test('parse an empty scope to page one', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })

    assert.deepEqual(paginator[PARSE]({}), { page: 1, perPage: 50 })
  })

  test('parse anything but a whole number of one or more to page one')
    .with(['0', '-2', '1.5', 'abc', '', ['2', '3']])
    .run(({ assert }, raw) => {
      const paginator = definePaginator({ perPage: 50 })

      assert.deepEqual(paginator[PARSE]({ page: raw }), { page: 1, perPage: 50 })
    })

  test('read a renamed field and not the default one', ({ assert }) => {
    const paginator = definePaginator({ perPage: 20, param: 'customers_page' })

    assert.deepEqual(paginator[PARSE]({ page: '3', customers_page: '2' }), {
      page: 2,
      perPage: 20,
    })
  })
})

test.group('Paginator | scopes', () => {
  test('parse the view scope from the keyword group scalars', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })
    const ctx = new RequestContext({
      ...request,
      search: { p: { page: '2', activity: { page: '5' } } },
    })

    assert.deepEqual(ctx.parse(view('list', { paginator })), {
      paginator: { values: { page: 2, perPage: 50 } },
    })
  })

  test('parse a zone scope from its own sub-object only', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })
    const owner = zone('activity', { paginator }, () => table([]).setFields([]))
    const ctx = new RequestContext({
      ...request,
      search: { p: { page: '2', activity: { page: '5' } } },
    })

    assert.deepEqual(ctx.parse(owner), { paginator: { values: { page: 5, perPage: 50 } } })
  })

  test('parse two paginators in one scope through their own fields', ({ assert }) => {
    const orders = definePaginator({ perPage: 50 })
    const customers = definePaginator({ perPage: 20, param: 'customers_page' })
    const ctx = new RequestContext({
      ...request,
      search: { p: { page: '2', customers_page: '4' } },
    })

    assert.deepEqual(ctx.parse(view('list', { orders, customers })), {
      orders: { values: { page: 2, perPage: 50 } },
      customers: { values: { page: 4, perPage: 20 } },
    })
  })

  test('give two scopes independent state from one definition', ({ assert }) => {
    const paginator = definePaginator({ perPage: 50 })
    const owner = zone('activity', { paginator }, () => table([]).setFields([]))
    const ctx = new RequestContext({
      ...request,
      search: { p: { page: '2', activity: { page: '5' } } },
    })

    assert.deepEqual(ctx.parse(view('list', { paginator })), {
      paginator: { values: { page: 2, perPage: 50 } },
    })
    assert.deepEqual(ctx.parse(owner), { paginator: { values: { page: 5, perPage: 50 } } })
  })
})

test.group('Paginator | apply', () => {
  test('run the callback with the page and the accumulator', ({ assert }) => {
    const paginator = definePaginator(
      { perPage: 50 },
      (page, args: { where?: string; skip?: number; take?: number }) => ({
        ...args,
        skip: (page.page - 1) * page.perPage,
        take: page.perPage,
      })
    )
    const ctx = new RequestContext({ ...request, search: { p: { page: '3' } } })

    const { paginator: parsed } = ctx.parse(view('list', { paginator }))

    assert.deepEqual(parsed.apply({ where: 'kept' }), { where: 'kept', skip: 100, take: 50 })
  })

  test('give a paginator defined without a callback no apply', ({ assert, expectTypeOf }) => {
    const paginator = definePaginator({ perPage: 50 })
    const ctx = new RequestContext(request)

    const { paginator: parsed } = ctx.parse(view('list', { paginator }))

    assert.notProperty(parsed, 'apply')
    expectTypeOf(parsed).toEqualTypeOf<{ readonly values: { page: number; perPage: number } }>()
  })
})
