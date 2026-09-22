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
import { defineSorter, Sorter } from '../src/sorter.ts'
import { fields } from '../src/builders/fields/main.ts'
import { RequestContext } from '../src/request_context.ts'

/** The view these builders are resolved under; no zone reads it here. */
const request = { kind: 'view' as const, resource: 'orders', name: 'list' }

test.group('Sorter', () => {
  test('reserve the frozen keyword and declare its field', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.date('created'), fields.text('title')] })

    assert.instanceOf(sorter, Sorter)
    assert.equal(sorter[KEYWORD], 's')
    assert.deepEqual(sorter.fieldNames(), ['by'])
    assert.equal(sorter.param(), 'by')
  })

  test('read the columns off the field declarations', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.date('created'), fields.text('title')] })

    assert.deepEqual(sorter.columns(), ['created', 'title'])
  })

  test('rename the field, never the keyword', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.number('total')], param: 'orders_by' })

    assert.equal(sorter[KEYWORD], 's')
    assert.deepEqual(sorter.fieldNames(), ['orders_by'])
    assert.equal(sorter.param(), 'orders_by')
  })

  test('refuse a field name outside the URL alphabet')
    .with(['a[b]', 'a.b', 'a b', ''])
    .run(({ assert }, param) => {
      assert.throws(
        () => defineSorter({ columns: [fields.date('created')], param }),
        `Invalid state field name "${param}". Use letters, digits, "_" and "-" only.`
      )
    })

  test('refuse a column that starts with "-" or contains a comma')
    .with(['-created', 'a,b'])
    .run(({ assert }, column) => {
      assert.throws(
        () => defineSorter({ columns: [fields.text(column)] }),
        `Invalid sort column "${column}". A column must not start with "-" or contain a comma.`
      )
    })

  test('refuse an empty column list', ({ assert }) => {
    assert.throws(() => defineSorter({ columns: [] }), 'A sorter needs at least one column.')
  })

  test('refuse a column declared twice', ({ assert }) => {
    assert.throws(
      () => defineSorter({ columns: [fields.date('created'), fields.text('created')] }),
      'Duplicate sort column "created". Declare each column one time.'
    )
  })

  test('parse one ascending and one descending column', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.date('created'), fields.text('title')] })

    assert.deepEqual(sorter[PARSE]({ by: 'created' }), [{ column: 'created', direction: 'asc' }])
    assert.deepEqual(sorter[PARSE]({ by: '-created' }), [{ column: 'created', direction: 'desc' }])
  })

  test('keep the priority order of a multi-column value', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.date('created'), fields.text('title')] })

    assert.deepEqual(sorter[PARSE]({ by: '-created,title' }), [
      { column: 'created', direction: 'desc' },
      { column: 'title', direction: 'asc' },
    ])
  })

  test('drop an undeclared column and keep the rest', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.date('created'), fields.text('title')] })

    assert.deepEqual(sorter[PARSE]({ by: 'bogus,-title' }), [
      { column: 'title', direction: 'desc' },
    ])
  })

  test('keep the first entry of a column that appears twice', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.date('created')] })

    assert.deepEqual(sorter[PARSE]({ by: '-created,created' }), [
      { column: 'created', direction: 'desc' },
    ])
  })

  test('parse an empty scope, a repeated key, and an empty entry to unsorted')
    .with([{}, { by: ['created', 'title'] }, { by: '' }, { by: ',' }] as const)
    .run(({ assert }, values) => {
      const sorter = defineSorter({ columns: [fields.date('created'), fields.text('title')] })

      assert.deepEqual(sorter[PARSE](values as never), [])
    })

  test('narrow the parsed column to the declared names', ({ expectTypeOf }) => {
    const sorter = defineSorter({ columns: [fields.date('created'), fields.text('title')] })

    expectTypeOf(sorter[PARSE]({})).toEqualTypeOf<
      { column: 'created' | 'title'; direction: 'asc' | 'desc' }[]
    >()
  })
})

test.group('Sorter | scopes', () => {
  test('parse the view scope and a zone scope independently', ({ assert }) => {
    const sorter = defineSorter({ columns: [fields.date('created'), fields.text('name')] })
    const owner = zone('activity', { sorter }, () => table([]).setFields([]))
    const ctx = new RequestContext({
      ...request,
      search: { s: { by: '-created', activity: { by: 'name' } } },
    })

    assert.deepEqual(ctx.parse(view('list', { sorter })), {
      sorter: { values: [{ column: 'created', direction: 'desc' }] },
    })
    assert.deepEqual(ctx.parse(owner), {
      sorter: { values: [{ column: 'name', direction: 'asc' }] },
    })
  })

  test('parse two sorters in one scope through their own fields', ({ assert }) => {
    const orders = defineSorter({ columns: [fields.date('created')] })
    const customers = defineSorter({ columns: [fields.text('name')], param: 'customers_by' })
    const ctx = new RequestContext({
      ...request,
      search: { s: { by: '-created', customers_by: 'name' } },
    })

    assert.deepEqual(ctx.parse(view('list', { orders, customers })), {
      orders: { values: [{ column: 'created', direction: 'desc' }] },
      customers: { values: [{ column: 'name', direction: 'asc' }] },
    })
  })
})

test.group('Sorter | apply', () => {
  test('run the callback with the applied sorts and the accumulator', ({ assert }) => {
    const sorter = defineSorter(
      { columns: [fields.date('created'), fields.text('name')] },
      (sorts, orderBy: string[]) => [
        ...orderBy,
        ...sorts.map(({ column, direction }) => `${column} ${direction}`),
        'id asc',
      ]
    )
    const ctx = new RequestContext({ ...request, search: { s: { by: '-created,name' } } })

    const { sorter: parsed } = ctx.parse(view('list', { sorter }))

    assert.deepEqual(parsed.apply(['kept']), ['kept', 'created desc', 'name asc', 'id asc'])
  })

  test('run the callback with an empty list when unsorted', ({ assert }) => {
    const sorter = defineSorter(
      { columns: [fields.date('created')] },
      (sorts, orderBy: string[]) => [...orderBy, ...sorts.map(({ column }) => column)]
    )
    const ctx = new RequestContext(request)

    const { sorter: parsed } = ctx.parse(view('list', { sorter }))

    assert.deepEqual(parsed.apply([]), [])
  })

  test('give a sorter defined without a callback no apply', ({ assert, expectTypeOf }) => {
    const sorter = defineSorter({ columns: [fields.date('created')] })
    const ctx = new RequestContext(request)

    const { sorter: parsed } = ctx.parse(view('list', { sorter }))

    assert.notProperty(parsed, 'apply')
    expectTypeOf(parsed).toEqualTypeOf<{
      readonly values: { column: 'created'; direction: 'asc' | 'desc' }[]
    }>()
  })
})
