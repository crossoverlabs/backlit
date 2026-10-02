/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { PARSE, RESOLVE, STRINGIFY, TO_NODE } from '../src/symbols.ts'
import { view } from '../src/builders/view.ts'
import { embed } from '../src/builders/embed.ts'
import { ZoneBuilder } from '../src/builders/zone.ts'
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

  test('declare the field names in control order', ({ assert }) => {
    const bar = defineFilters([filters.text('search'), filters.toggle('paid')])

    assert.deepEqual(bar.fieldNames(), ['search', 'paid'])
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

  test('parse a scope with nothing in it to undefined values', ({ assert }) => {
    const bar = defineFilters([filters.text('search'), filters.toggle('paid')])

    assert.deepEqual(bar[PARSE]({}), { search: undefined, paid: undefined })
  })
})

test.group('Filters | text', () => {
  const bar = defineFilters([filters.text('search')])

  test('parse the text with surrounding whitespace removed', ({ assert }) => {
    assert.deepEqual(bar[PARSE]({ search: '  boots  ' }), { search: 'boots' })
  })

  test('parse whitespace-only text to undefined, since it filters nothing', ({ assert }) => {
    assert.deepEqual(bar[PARSE]({ search: '   ' }), { search: undefined })
  })

  test('drop anything that is not one string')
    .with([['a', 'b'], 42, true, { q: 'x' }])
    .run(({ assert }, raw) => {
      assert.deepEqual(bar[PARSE]({ search: raw as never }), { search: undefined })
    })

  test('stringify the text as it is', ({ assert }) => {
    assert.equal(bar.get('search')[STRINGIFY]('boots'), 'boots')
  })
})

test.group('Filters | select', () => {
  test('parse one declared option', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES)])

    assert.deepEqual(bar[PARSE]({ status: 'active' }), { status: 'active' })
  })

  test('drop an unknown option and a repeated key, with one cardinality', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES)])

    assert.deepEqual(bar[PARSE]({ status: 'bogus' }), { status: undefined })
    assert.deepEqual(bar[PARSE]({ status: ['active', 'archived'] }), { status: undefined })
  })

  test('keep the valid members of a many set and drop the rest', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES).setCardinality('many')])

    assert.deepEqual(bar[PARSE]({ status: ['active', 'bogus', 42] as never }), {
      status: ['active'],
    })
    assert.deepEqual(bar[PARSE]({ status: 'archived' }), { status: ['archived'] })
  })

  test('parse a many set with nothing valid left to undefined', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES).setCardinality('many')])

    assert.deepEqual(bar[PARSE]({ status: ['bogus'] }), { status: undefined })
  })

  test('narrow the parsed value to the declared options', ({ expectTypeOf }) => {
    const one = defineFilters([filters.select('status', STATUSES)])
    const many = defineFilters([filters.select('status', STATUSES).setCardinality('many')])

    expectTypeOf(one[PARSE]({}).status).toEqualTypeOf<'active' | 'archived' | undefined>()
    expectTypeOf(many[PARSE]({}).status).toEqualTypeOf<('active' | 'archived')[] | undefined>()
  })

  test('stringify one option as its value and a many set as the array', ({ assert }) => {
    const one = defineFilters([filters.select('status', STATUSES)])
    const many = defineFilters([filters.select('status', STATUSES).setCardinality('many')])

    assert.equal(one.get('status')[STRINGIFY]('active'), 'active')
    assert.deepEqual(many.get('status')[STRINGIFY](['active', 'archived']), ['active', 'archived'])
  })
})

test.group('Filters | toggle', () => {
  const bar = defineFilters([filters.toggle('paid')])

  test('parse the yes and no spellings in any letter case', ({ assert }) => {
    assert.deepEqual(bar[PARSE]({ paid: 'true' }), { paid: true })
    assert.deepEqual(bar[PARSE]({ paid: '1' }), { paid: true })
    assert.deepEqual(bar[PARSE]({ paid: 'FALSE' }), { paid: false })
    assert.deepEqual(bar[PARSE]({ paid: '0' }), { paid: false })
  })

  test('parse anything else to the not-filtering state')
    .with(['maybe', true, 1, ['true']])
    .run(({ assert }, raw) => {
      assert.deepEqual(bar[PARSE]({ paid: raw as never }), { paid: undefined })
    })

  test('stringify the flag in the spelling the parse reads first', ({ assert }) => {
    assert.equal(bar.get('paid')[STRINGIFY](true), 'true')
    assert.equal(bar.get('paid')[STRINGIFY](false), 'false')
  })
})

test.group('Filters | date range', () => {
  const bar = defineFilters([filters.dateRange('created')])

  test('parse a closed range and each open end', ({ assert }) => {
    assert.deepEqual(bar[PARSE]({ created: '2026-01-01..2026-02-01' }), {
      created: { from: '2026-01-01', to: '2026-02-01' },
    })
    assert.deepEqual(bar[PARSE]({ created: '2026-01-01..' }), { created: { from: '2026-01-01' } })
    assert.deepEqual(bar[PARSE]({ created: '..2026-02-01' }), { created: { to: '2026-02-01' } })
  })

  test('drop the whole value when a written side is not a date')
    .with(['2026-02-30..', 'jan..2026-02-01', '2026-1-1..'])
    .run(({ assert }, raw) => {
      assert.deepEqual(bar[PARSE]({ created: raw }), { created: undefined })
    })

  test('drop a range with both ends empty, no separator, or reversed ends', ({ assert }) => {
    assert.deepEqual(bar[PARSE]({ created: '..' }), { created: undefined })
    assert.deepEqual(bar[PARSE]({ created: '2026-01-01' }), { created: undefined })
    assert.deepEqual(bar[PARSE]({ created: '2026-02-01..2026-01-01' }), { created: undefined })
  })

  test('stringify a closed range, each open end, and both ends open as nothing', ({ assert }) => {
    const created = bar.get('created')

    assert.equal(
      created[STRINGIFY]({ from: '2026-01-01', to: '2026-02-01' }),
      '2026-01-01..2026-02-01'
    )
    assert.equal(created[STRINGIFY]({ from: '2026-01-01' }), '2026-01-01..')
    assert.equal(created[STRINGIFY]({ to: '2026-02-01' }), '..2026-02-01')
    assert.equal(created[STRINGIFY]({}), '')
  })
})

test.group('Filters | number range', () => {
  const bar = defineFilters([filters.numberRange('price', { min: 0, max: 1000, step: 10 })])

  test('parse a closed range and each open end', ({ assert }) => {
    assert.deepEqual(bar[PARSE]({ price: '100..500' }), { price: { from: 100, to: 500 } })
    assert.deepEqual(bar[PARSE]({ price: '100..' }), { price: { from: 100 } })
    assert.deepEqual(bar[PARSE]({ price: '..500.5' }), { price: { to: 500.5 } })
  })

  test('drop the whole value when a written side is not a number')
    .with(['abc..', '1e3..', '10..0x20', ' 10 ..20'])
    .run(({ assert }, raw) => {
      assert.deepEqual(bar[PARSE]({ price: raw }), { price: undefined })
    })

  test('drop a range with both ends empty, no separator, reversed ends, or a side out of bounds', ({
    assert,
  }) => {
    assert.deepEqual(bar[PARSE]({ price: '..' }), { price: undefined })
    assert.deepEqual(bar[PARSE]({ price: '100' }), { price: undefined })
    assert.deepEqual(bar[PARSE]({ price: '500..100' }), { price: undefined })
    assert.deepEqual(bar[PARSE]({ price: '-1..' }), { price: undefined })
    assert.deepEqual(bar[PARSE]({ price: '..1001' }), { price: undefined })
  })

  test('stringify a closed range, each open end, and both ends open as nothing', ({ assert }) => {
    const price = bar.get('price')

    assert.equal(price[STRINGIFY]({ from: 100, to: 500 }), '100..500')
    assert.equal(price[STRINGIFY]({ from: 100 }), '100..')
    assert.equal(price[STRINGIFY]({ to: 500 }), '..500')
    assert.equal(price[STRINGIFY]({}), '')
  })

  test('emit the scale on the node, the step only when set', ({ assert }) => {
    assert.deepEqual(bar.get('price')[TO_NODE](), {
      kind: 'number-range',
      name: 'price',
      label: '',
      min: 0,
      max: 1000,
      step: 10,
    })
    assert.deepEqual(filters.numberRange('beds', { min: 1, max: 6 }).setLabel('Beds')[TO_NODE](), {
      kind: 'number-range',
      name: 'beds',
      label: 'Beds',
      min: 1,
      max: 6,
    })
  })

  test('refuse a scale with min at or above max, or a step at or below zero', ({ assert }) => {
    assert.throws(
      () => filters.numberRange('price', { min: 10, max: 10 }),
      'Invalid scale for number-range filter "price": min must be below max.'
    )
    assert.throws(
      () => filters.numberRange('price', { min: 0, max: 10, step: 0 }),
      'Invalid scale for number-range filter "price": step must be above zero.'
    )
  })

  test('narrow the parsed value to the range shape', ({ expectTypeOf }) => {
    expectTypeOf(bar[PARSE]({}).price).toEqualTypeOf<{ from?: number; to?: number } | undefined>()
  })
})

test.group('Filters | period', () => {
  const bar = defineFilters([filters.period('bucket', ['week', 'month'])])

  test('parse one declared unit', ({ assert }) => {
    assert.deepEqual(bar[PARSE]({ bucket: 'week' }), { bucket: 'week' })
  })

  test('drop a unit that was not declared, even a valid one elsewhere', ({ assert }) => {
    assert.deepEqual(bar[PARSE]({ bucket: 'year' }), { bucket: undefined })
  })

  test('narrow the parsed value to the declared units', ({ expectTypeOf }) => {
    expectTypeOf(bar[PARSE]({}).bucket).toEqualTypeOf<'week' | 'month' | undefined>()
  })

  test('stringify the unit as it is', ({ assert }) => {
    assert.equal(bar.get('bucket')[STRINGIFY]('week'), 'week')
  })
})

test.group('View | state bindings', () => {
  test('mint the bindings once, under the view scope', ({ assert }) => {
    const bar = defineFilters([filters.text('search')])
    const builder = view('list', { filters: bar })

    assert.strictEqual(builder.state.filters.atom, bar)
    assert.isUndefined(builder.state.filters.zone)
    assert.strictEqual(builder.state.filters, builder.state.filters)
  })

  test('hold no bindings when the view registered no atoms', ({ assert }) => {
    assert.deepEqual(view('list').state, {})
  })
})

test.group('Zone | IDs', () => {
  test('refuse a zone ID named after a view-scope field of the same kind', ({ assert }) => {
    const bar = defineFilters([filters.text('queue')])
    const ctx = new RequestContext(request)
    ctx.reserveStateFields(view('list', { filters: bar }).state)

    assert.throws(
      () => ctx.register('queue', [defineFilters([filters.text('search')])]),
      'The name "queue" is a zone ID and a view-scope state field under the "f" keyword. Rename one of the two.'
    )
  })

  test('allow the name when the zone has no atoms of that kind', ({ assert }) => {
    const bar = defineFilters([filters.text('queue')])
    const ctx = new RequestContext(request)
    ctx.reserveStateFields(view('list', { filters: bar }).state)

    assert.doesNotThrow(() => ctx.register('queue'))
  })

  test('refuse the collision through the view definition', async ({ assert }) => {
    const reports = defineResource('reports', [])
    const viewBar = defineFilters([filters.text('queue')])
    const zoneBar = defineFilters([filters.text('search')])
    const queue = reports.zone('queue', { filters: zoneBar }).use(() => table([]).setFields([]))
    const definition = reports
      .view('overview', { filters: viewBar })
      .use(() => [embed(queue).setId('queue')])

    await assert.rejects(
      () => definition.resolve(new RequestContext(request)),
      'The name "queue" is a zone ID and a view-scope state field under the "f" keyword. Rename one of the two.'
    )
  })
})

test.group('Zone | state bindings', () => {
  test('mint the bindings once, under the zone ID', ({ assert }) => {
    const bar = defineFilters([filters.text('search')])
    const builder = new ZoneBuilder('orders_activity', { filters: bar })

    assert.strictEqual(builder.state.filters.atom, bar)
    assert.equal(builder.state.filters.zone, 'orders_activity')
    assert.strictEqual(builder.state.filters, builder.state.filters)
  })

  test('hold no bindings when the zone registered no atoms', ({ assert }) => {
    assert.deepEqual(new ZoneBuilder('orders_activity').state, {})
  })

  test('hand the resolver a builder with the zone ID', async ({ assert }) => {
    const bar = defineFilters([filters.text('search')])
    let received: ZoneBuilder<{ filters: typeof bar }> | undefined

    const activity = defineResource('orders', [])
      .zone('activity', { filters: bar })
      .use((_, self) => {
        received = self
        return table([]).setFields([])
      })
    await embed(activity)[RESOLVE](new RequestContext(request))

    assert.equal(received?.id, 'orders_activity')
    assert.equal(received?.state.filters.zone, 'orders_activity')
  })
})

test.group('RequestContext | parse', () => {
  test('parses the view scope from its keyword group scalars', ({ assert }) => {
    const bar = defineFilters([filters.select('status', STATUSES), filters.text('title')])
    const ctx = new RequestContext({
      ...request,
      search: { f: { status: 'active', queue: { title: 'boots' } } },
    })

    assert.deepEqual(ctx.parse(view('list', { filters: bar })), {
      filters: { values: { status: 'active', title: undefined } },
    })
  })

  test('parses a zone scope from its own sub-object only', ({ assert }) => {
    const bar = defineFilters([filters.text('search')])
    const owner = new ZoneBuilder('queue', { filters: bar })
    const ctx = new RequestContext({
      ...request,
      search: { f: { search: 'root text', queue: { search: 'boots' } } },
    })

    assert.deepEqual(ctx.parse(owner), { filters: { values: { search: 'boots' } } })
  })

  test('parses every filter to undefined when the request carried no query', ({ assert }) => {
    const bar = defineFilters([filters.text('search'), filters.toggle('paid')])
    const ctx = new RequestContext(request)

    assert.deepEqual(ctx.parse(view('list', { filters: bar })), {
      filters: { values: { search: undefined, paid: undefined } },
    })
  })

  test('ignores a nested object where a value belongs', ({ assert }) => {
    // The invalid state deeper bracket keys parse to. The kinds drop what is
    // not one string or one set of strings.
    const bar = defineFilters([filters.text('search')])
    const ctx = new RequestContext({
      ...request,
      search: { f: { queue: { search: { deep: 'x' } as never } } },
    })
    const owner = new ZoneBuilder('queue', { filters: bar })

    assert.deepEqual(ctx.parse(owner), { filters: { values: { search: undefined } } })
  })
})

test.group('RequestContext | apply', () => {
  test('run the callback once with every value and the accumulator', ({ assert }) => {
    const calls: unknown[] = []
    const bar = defineFilters(
      [filters.select('status', STATUSES), filters.text('search')],
      (values, where: { status?: string; search?: string }) => {
        calls.push(values)
        return { ...where, ...(values.status && { status: values.status }) }
      }
    )
    const ctx = new RequestContext({ ...request, search: { f: { status: 'active' } } })

    const { filters: parsed } = ctx.parse(view('list', { filters: bar }))

    assert.deepEqual(parsed.apply({ search: 'kept' }), { search: 'kept', status: 'active' })
    assert.deepEqual(calls, [{ status: 'active', search: undefined }])
  })

  test('pass the extra arguments through to the callback', ({ assert }) => {
    const bar = defineFilters(
      [filters.text('search')],
      (values, where: string[], owner: string) => [...where, `${owner}:${values.search}`]
    )
    const ctx = new RequestContext({ ...request, search: { f: { search: 'boots' } } })

    const { filters: parsed } = ctx.parse(view('list', { filters: bar }))

    assert.deepEqual(parsed.apply([], 'me'), ['me:boots'])
  })

  test('give a bar defined without a callback no apply', ({ assert, expectTypeOf }) => {
    const bar = defineFilters([filters.text('search')])
    const ctx = new RequestContext(request)

    const { filters: parsed } = ctx.parse(view('list', { filters: bar }))

    assert.notProperty(parsed, 'apply')
    expectTypeOf(parsed).toEqualTypeOf<{
      readonly values: { readonly search: string | undefined }
    }>()
  })

  test('return the wider object a callback builds from the accumulator', ({ expectTypeOf }) => {
    // A flat query grows through the atoms: the filters add their keys, and
    // the paginator adds the page. Each apply returns what its callback
    // returns, so the chain types the final query.
    const bar = defineFilters([filters.text('search')], (values, query: { status?: string }) => ({
      ...query,
      search: values.search,
    }))
    const ctx = new RequestContext(request)

    const { filters: parsed } = ctx.parse(view('list', { filters: bar }))

    expectTypeOf(parsed.apply({})).toEqualTypeOf<{ search: string | undefined; status?: string }>()
  })

  test('type the accumulator from the callback', ({ expectTypeOf }) => {
    const bar = defineFilters(
      [filters.text('search')],
      (_, where: { search?: string }, owner: string) => ({ ...where, owner })
    )
    const ctx = new RequestContext(request)

    const { filters: parsed } = ctx.parse(view('list', { filters: bar }))

    expectTypeOf(parsed.apply).parameters.toEqualTypeOf<[{ search?: string }, string]>()
    expectTypeOf(parsed.apply).returns.toEqualTypeOf<{ owner: string; search?: string }>()
  })
})

test.group('Panel | filters slot', () => {
  test('emit the bar with the address and the declared filters', async ({ assert }) => {
    const bar = defineFilters([
      filters.select('status', [...STATUSES]).setLabel('Status'),
      filters.text('search').setLabel('Search'),
      filters.toggle('paid').setLabel('Paid'),
      filters.dateRange('created').setLabel('Created'),
      filters.period('bucket', ['week', 'month']).setLabel('Bucket'),
    ])
    const node = await panel([])
      .setFilters(view('list', { filters: bar }).state.filters)
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'panel',
      slots: {
        content: [],
        filters: {
          kind: 'filters',
          address: { kind: 'view', resource: 'orders', name: 'list' },
          keyword: 'f',
          definesResult: true,
          dependsOnResult: false,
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

  test('emit the zone scope when the binding is a zone binding', async ({ assert }) => {
    const bar = defineFilters([filters.text('search').setLabel('Search')])
    const owner = new ZoneBuilder('activity', { filters: bar })

    const node = await panel([])
      .setFilters(owner.state.filters)
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node.slots.filters, {
      kind: 'filters',
      address: { kind: 'view', resource: 'orders', name: 'list' },
      zone: 'activity',
      keyword: 'f',
      definesResult: true,
      dependsOnResult: false,
      filters: [{ kind: 'text', name: 'search', label: 'Search' }],
    })
  })

  test('emit the args the view was addressed with', async ({ assert }) => {
    const bar = defineFilters([filters.text('search').setLabel('Search')])
    const ctx = new RequestContext({ ...request, name: 'detail', args: ['42'] })

    const node = await panel([])
      .setFilters(view('detail', { filters: bar }).state.filters)
      [RESOLVE](ctx)

    assert.deepEqual(node.slots.filters, {
      kind: 'filters',
      address: { kind: 'view', resource: 'orders', name: 'detail', args: ['42'] },
      keyword: 'f',
      definesResult: true,
      dependsOnResult: false,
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
    const bar = defineFilters([filters.text('search').setLabel('Search')])

    const node = await section('Orders')
      .setFilters(view('list', { filters: bar }).state.filters)
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'section',
      title: 'Orders',
      slots: {
        content: [],
        filters: {
          kind: 'filters',
          address: { kind: 'view', resource: 'orders', name: 'list' },
          keyword: 'f',
          definesResult: true,
          dependsOnResult: false,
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
