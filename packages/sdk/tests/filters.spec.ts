/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { RESOLVE } from '../src/symbols.ts'
import { view } from '../src/builders/view.ts'
import { zone } from '../src/builders/zone.ts'
import { panel } from '../src/builders/panel.ts'
import { table } from '../src/builders/table.ts'
import { section } from '../src/builders/section.ts'
import { RequestContext } from '../src/request_context.ts'
import { defineResource } from '../src/resource.ts'
import { defineFilters, FilterBar } from '../src/filter_bar.ts'
import { filters } from '../src/builders/filters/factory.ts'

/** The view these builders are resolved under; no zone reads it here. */
const request = { kind: 'view' as const, resource: 'orders', name: 'list' }

const STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
] as const

test.group('FilterBar', () => {
  test('hold the declaration in control order', ({ assert }) => {
    const bar = defineFilters([filters.text('search'), filters.toggle('paid')])

    assert.instanceOf(bar, FilterBar)
    assert.deepEqual(
      bar.list().map((filter) => filter[Symbol.for('filterName') as never]),
      ['search', 'paid']
    )
  })

  test('refuse a name outside the URL alphabet')
    .with(['queue[status]', 'a.b', 'a b', 'a&b', 'a%b', ''])
    .run(({ assert }, name) => {
      assert.throws(
        () => defineFilters([filters.text(name)]),
        `Invalid filter name "${name}". Use letters, digits, "_" and "-" only.`
      )
    })

  test('refuse two filters under one name', ({ assert }) => {
    assert.throws(
      () => defineFilters([filters.text('status'), filters.toggle('status')]),
      'Duplicate filter "status" in one declaration. A filter name must be unique within its declaration.'
    )
  })

  test('return one named filter', ({ assert }) => {
    const search = filters.text('search')
    const bar = defineFilters([search, filters.toggle('paid')])

    assert.strictEqual(bar.get('search'), search)
  })

  test('throw for a name the declaration does not have', ({ assert }) => {
    const bar = defineFilters([filters.text('search')])

    assert.throws(
      () => bar.get('missing' as never),
      'Cannot get unknown filter "missing" from the declaration.'
    )
  })

  test('parse a namespace with nothing in it to undefined values', ({ assert }) => {
    const bar = defineFilters([filters.text('search'), filters.toggle('paid')])

    assert.deepEqual(bar.parse({}), { search: undefined, paid: undefined })
  })
})

test.group('Filters | text', () => {
  const bar = defineFilters([filters.text('search')])

  test('parse the text with surrounding whitespace removed', ({ assert }) => {
    assert.deepEqual(bar.parse({ search: '  boots  ' }), { search: 'boots' })
  })

  test('parse whitespace-only text to undefined, since it filters nothing', ({ assert }) => {
    assert.deepEqual(bar.parse({ search: '   ' }), { search: undefined })
  })

  test('drop anything that is not one string')
    .with([['a', 'b'], 42, true, { q: 'x' }])
    .run(({ assert }, raw) => {
      assert.deepEqual(bar.parse({ search: raw }), { search: undefined })
    })
})

test.group('Filters | select', () => {
  test('parse one declared option', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES)])

    assert.deepEqual(bar.parse({ status: 'active' }), { status: 'active' })
  })

  test('drop an unknown option and a repeated key, with one cardinality', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES)])

    assert.deepEqual(bar.parse({ status: 'bogus' }), { status: undefined })
    assert.deepEqual(bar.parse({ status: ['active', 'archived'] }), { status: undefined })
  })

  test('keep the valid members of a many set and drop the rest', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES).useCardinality('many')])

    assert.deepEqual(bar.parse({ status: ['active', 'bogus', 42] }), { status: ['active'] })
    assert.deepEqual(bar.parse({ status: 'archived' }), { status: ['archived'] })
  })

  test('parse a many set with nothing valid left to undefined', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES).useCardinality('many')])

    assert.deepEqual(bar.parse({ status: ['bogus'] }), { status: undefined })
  })

  test('narrow the parsed value to the declared options', ({ expectTypeOf }) => {
    const one = defineFilters([filters.select('status', STATUSES)])
    const many = defineFilters([filters.select('status', STATUSES).useCardinality('many')])

    expectTypeOf(one.parse({}).status).toEqualTypeOf<'active' | 'archived' | undefined>()
    expectTypeOf(many.parse({}).status).toEqualTypeOf<('active' | 'archived')[] | undefined>()
  })
})

test.group('Filters | toggle', () => {
  const bar = defineFilters([filters.toggle('paid')])

  test('parse the yes and no spellings in any letter case', ({ assert }) => {
    assert.deepEqual(bar.parse({ paid: 'true' }), { paid: true })
    assert.deepEqual(bar.parse({ paid: '1' }), { paid: true })
    assert.deepEqual(bar.parse({ paid: 'FALSE' }), { paid: false })
    assert.deepEqual(bar.parse({ paid: '0' }), { paid: false })
  })

  test('parse anything else to the not-filtering state')
    .with(['maybe', true, 1, ['true']])
    .run(({ assert }, raw) => {
      assert.deepEqual(bar.parse({ paid: raw }), { paid: undefined })
    })
})

test.group('Filters | date range', () => {
  const bar = defineFilters([filters.dateRange('created')])

  test('parse a closed range and each open end', ({ assert }) => {
    assert.deepEqual(bar.parse({ created: '2026-01-01..2026-02-01' }), {
      created: { from: '2026-01-01', to: '2026-02-01' },
    })
    assert.deepEqual(bar.parse({ created: '2026-01-01..' }), { created: { from: '2026-01-01' } })
    assert.deepEqual(bar.parse({ created: '..2026-02-01' }), { created: { to: '2026-02-01' } })
  })

  test('drop the whole value when a written side is not a date')
    .with(['2026-02-30..', 'jan..2026-02-01', '2026-1-1..'])
    .run(({ assert }, raw) => {
      assert.deepEqual(bar.parse({ created: raw }), { created: undefined })
    })

  test('drop a range with both ends empty, no separator, or reversed ends', ({ assert }) => {
    assert.deepEqual(bar.parse({ created: '..' }), { created: undefined })
    assert.deepEqual(bar.parse({ created: '2026-01-01' }), { created: undefined })
    assert.deepEqual(bar.parse({ created: '2026-02-01..2026-01-01' }), { created: undefined })
  })
})

test.group('Filters | period', () => {
  const bar = defineFilters([filters.period('bucket', ['week', 'month'])])

  test('parse one declared unit', ({ assert }) => {
    assert.deepEqual(bar.parse({ bucket: 'week' }), { bucket: 'week' })
  })

  test('drop a unit that was not declared, even a valid one elsewhere', ({ assert }) => {
    assert.deepEqual(bar.parse({ bucket: 'year' }), { bucket: undefined })
  })

  test('narrow the parsed value to the declared units', ({ expectTypeOf }) => {
    expectTypeOf(bar.parse({}).bucket).toEqualTypeOf<'week' | 'month' | undefined>()
  })
})

test.group('View | filters binding', () => {
  test('mint the binding once, under the root namespace', ({ assert }) => {
    const bar = defineFilters([filters.text('search')])
    const builder = view('list', bar)

    assert.strictEqual(builder.filters.bar, bar)
    assert.isUndefined(builder.filters.zone)
    assert.strictEqual(builder.filters, builder.filters)
  })

  test('throw when the view never bound filters', ({ assert }) => {
    assert.throws(() => view('list').filters, 'No filters are bound to "list".')
  })
})

test.group('Zone | names', () => {
  test('refuse a name outside the URL alphabet', ({ assert }) => {
    assert.throws(
      () => zone('queue[x]', () => table().setFields([]).withData([])),
      'Invalid zone name "queue[x]". Use letters, digits, "_" and "-" only.'
    )
  })

  test('refuse a zone named after a root filter, on every request', ({ assert }) => {
    const ctx = new RequestContext(request)
    ctx.reserveFilterNames(['queue'])

    assert.throws(
      () => ctx.register('queue'),
      'The name "queue" is a zone and a root filter in one view. A root filter must not use a zone name.'
    )
  })

  test('refuse the collision through the view definition', async ({ assert }) => {
    const reports = defineResource('reports', [])
    const bar = defineFilters([filters.text('queue')])
    const definition = reports.view('overview', { filters: bar }, () => [
      zone('queue', () => table().setFields([]).withData([])),
    ])

    await assert.rejects(
      () => definition.resolve(new RequestContext(request)),
      'The name "queue" is a zone and a root filter in one view. A root filter must not use a zone name.'
    )
  })
})

test.group('Zone | filters binding', () => {
  test('mint the binding once, under the zone namespace', ({ assert }) => {
    const bar = defineFilters([filters.text('search')])
    const builder = zone('activity', { filters: bar }, () => table().setFields([]).withData([]))

    assert.strictEqual(builder.filters.bar, bar)
    assert.equal(builder.filters.zone, 'activity')
    assert.strictEqual(builder.filters, builder.filters)
  })

  test('throw when the zone never bound filters', ({ assert }) => {
    const builder = zone('activity', () => table().setFields([]).withData([]))

    assert.throws(() => builder.filters, 'No filters are bound to "activity".')
  })

  test('hand the builder to its own callback', async ({ assert }) => {
    const bar = defineFilters([filters.text('search')])
    let received: unknown

    const builder = zone('activity', { filters: bar }, (_, self) => {
      received = self
      return table().setFields([]).withData([])
    })
    await builder[RESOLVE](new RequestContext(request))

    assert.strictEqual(received, builder)
  })
})

test.group('RequestContext | parseFilters', () => {
  test('parses the root binding from the top-level values', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES), filters.text('title')])
    const ctx = new RequestContext({
      ...request,
      search: { status: 'active', queue: { title: 'boots' } },
    })

    assert.deepEqual(ctx.parseFilters(view('list', bar).filters), {
      status: 'active',
      title: undefined,
    })
  })

  test('parses a zone binding from its own group only', ({ assert }) => {
    const bar = defineFilters([filters.text('search')])
    const owner = zone('queue', { filters: bar }, () => table().setFields([]).withData([]))
    const ctx = new RequestContext({
      ...request,
      search: { search: 'root text', queue: { search: 'boots' } },
    })

    assert.deepEqual(ctx.parseFilters(owner.filters), { search: 'boots' })
  })

  test('parses every filter to undefined when the request carried no query', ({ assert }) => {
    const bar = defineFilters([filters.text('search'), filters.toggle('paid')])
    const ctx = new RequestContext(request)

    assert.deepEqual(ctx.parseFilters(view('list', bar).filters), {
      search: undefined,
      paid: undefined,
    })
  })

  test('ignores a nested object where a value belongs', ({ assert }) => {
    // The invalid state deeper bracket keys parse to. The kinds drop what is
    // not one string or one set of strings.
    const bar = defineFilters([filters.text('search')])
    const ctx = new RequestContext({
      ...request,
      search: { queue: { search: { deep: 'x' } as never } },
    })
    const owner = zone('queue', { filters: bar }, () => table().setFields([]).withData([]))

    assert.deepEqual(ctx.parseFilters(owner.filters), { search: undefined })
  })
})

test.group('Panel | filters slot', () => {
  test('emit the bar with the address and the declared filters', async ({ assert }) => {
    const bar = defineFilters([
      filters.select('status', [...STATUSES]).useLabel('Status'),
      filters.text('search').useLabel('Search'),
      filters.toggle('paid').useLabel('Paid'),
      filters.dateRange('created').useLabel('Created'),
      filters.period('bucket', ['week', 'month']).useLabel('Bucket'),
    ])
    const node = await panel([])
      .useFilters(view('list', bar).filters)
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'panel',
      slots: {
        content: [],
        filters: {
          kind: 'filters',
          resource: 'orders',
          view: 'list',
          filters: [
            { kind: 'select', name: 'status', label: 'Status', options: [...STATUSES] },
            { kind: 'text', name: 'search', label: 'Search' },
            { kind: 'toggle', name: 'paid', label: 'Paid' },
            { kind: 'date-range', name: 'created', label: 'Created' },
            { kind: 'period', name: 'bucket', label: 'Bucket', units: ['week', 'month'] },
          ],
        },
      },
    })
  })

  test('emit the zone namespace when the binding is a zone binding', async ({ assert }) => {
    const bar = defineFilters([filters.text('search').useLabel('Search')])
    const owner = zone('activity', { filters: bar }, () => table().setFields([]).withData([]))

    const node = await panel([]).useFilters(owner.filters)[RESOLVE](new RequestContext(request))

    assert.deepEqual(node.slots.filters, {
      kind: 'filters',
      resource: 'orders',
      view: 'list',
      zone: 'activity',
      filters: [{ kind: 'text', name: 'search', label: 'Search' }],
    })
  })

  test('emit the args the view was addressed with', async ({ assert }) => {
    const bar = defineFilters([filters.text('search').useLabel('Search')])
    const ctx = new RequestContext({ ...request, name: 'detail', args: ['42'] })

    const node = await panel([]).useFilters(view('detail', bar).filters)[RESOLVE](ctx)

    assert.deepEqual(node.slots.filters, {
      kind: 'filters',
      resource: 'orders',
      view: 'detail',
      args: ['42'],
      filters: [{ kind: 'text', name: 'search', label: 'Search' }],
    })
  })

  test('leave the slot off entirely when no bar was placed', async ({ assert }) => {
    const node = await panel([])[RESOLVE](new RequestContext(request))

    assert.notProperty(node.slots, 'filters')
  })
})

test.group('Section | filters slot', () => {
  test('emit the bar the same way a panel does', async ({ assert }) => {
    const bar = defineFilters([filters.text('search').useLabel('Search')])

    const node = await section('Orders')
      .useFilters(view('list', bar).filters)
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'section',
      title: 'Orders',
      slots: {
        content: [],
        filters: {
          kind: 'filters',
          resource: 'orders',
          view: 'list',
          filters: [{ kind: 'text', name: 'search', label: 'Search' }],
        },
      },
    })
  })

  test('leave the slot off entirely when no bar was placed', async ({ assert }) => {
    const node = await section()[RESOLVE](new RequestContext(request))

    assert.notProperty(node.slots, 'filters')
  })
})
