/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { panel } from '../src/builders/panel.ts'
import { RESOLVE, TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { linkTo } from '../src/builders/link_target.ts'
import { visitTo } from '../src/builders/visit_target.ts'
import { defineResource } from '../src/resource.ts'
import { defineFilters } from '../src/filter_bar.ts'
import { definePaginator } from '../src/paginator.ts'
import { filters } from '../src/builders/filters/factory.ts'
import { RequestContext } from '../src/request_context.ts'

const STAGES = [
  { value: 'offer', label: 'Offer' },
  { value: 'won', label: 'Won' },
] as const

/* A list with two filter declarations and a paginator, the shape a segments block needs. */
const deals = defineResource('deals', [fields.text('id')])
const dealList = deals
  .view('list', {
    filters: defineFilters([
      filters.text('search'),
      filters.select('stage', STAGES).setCardinality('many'),
      filters.toggle('mine'),
      filters.dateRange('closes'),
    ]),
    status: defineFilters([filters.select('status', STAGES)]),
    paginator: definePaginator({ perPage: 10 }),
  })
  .use(() => [])
const bare = deals.view('bare').use(() => [])

/** The view a visit control is resolved under. */
const request = { kind: 'view' as const, resource: 'dashboard', name: 'home' }

test.group('Link target | filters', () => {
  test('spell every filter kind as the view scope search state', ({ assert }) => {
    const link = linkTo(dealList, [], {
      filters: {
        search: 'boots',
        stage: ['offer'],
        mine: true,
        closes: { from: '2026-01-01' },
        status: 'won',
      },
    })

    assert.deepEqual(link[TO_NODE](), { kind: 'link', resource: 'deals', view: 'list' })
    assert.deepEqual(link.valueFor(undefined), {
      search: {
        f: {
          search: 'boots',
          stage: ['offer'],
          mine: 'true',
          closes: '2026-01-01..',
          status: 'won',
        },
      },
    })
  })

  test('read the filters per record when given as a function', ({ assert }) => {
    const link = linkTo(() => dealList, [], {
      filters: (row: { stage: 'offer' | 'won' }) => ({ stage: [row.stage] }),
    })

    assert.deepEqual(link.valueFor({ stage: 'won' }), { search: { f: { stage: ['won'] } } })
  })

  test('leave out a value that spells to nothing, and the search when nothing is left', ({
    assert,
  }) => {
    const link = linkTo(dealList, [], { filters: { closes: {}, search: undefined } })

    assert.deepEqual(link.valueFor(undefined), {})
  })

  test('throw for a filter the view does not register', ({ assert }) => {
    const link = linkTo(dealList, [], { filters: { nope: 'x' } as never })

    assert.throws(
      () => link.valueFor(undefined),
      'View target "deals/list" names the filter "nope", which the view does not register.'
    )
  })

  test('type the filters from the view', ({ assert }) => {
    // @ts-expect-error an unknown filter name does not compile
    linkTo(dealList, [], { filters: { nope: 'x' } })
    // @ts-expect-error a many select takes an array
    linkTo(dealList, [], { filters: { stage: 'offer' } })
    // @ts-expect-error a toggle takes a boolean
    linkTo(dealList, [], { filters: { mine: 'true' } })
    // @ts-expect-error a view with no filters takes no key
    linkTo(bare, [], { filters: { stage: ['offer'] } })

    assert.deepEqual(linkTo(bare, [], { filters: {} }).valueFor(undefined), {})
  })
})

test.group('Visit target | filters', () => {
  test('carry the filters of a static presentation beside the mode', async ({ assert }) => {
    const node = await panel([])
      .setActions([
        visitTo(dealList, [], { text: 'Won deals', mode: 'drawer', filters: { status: 'won' } }),
      ])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node.actions, [
      {
        kind: 'visit',
        resource: 'deals',
        view: 'list',
        mode: 'drawer',
        text: 'Won deals',
        search: { f: { status: 'won' } },
      },
    ])
  })

  test('carry the filters a presentation callback returns', async ({ assert }) => {
    const node = await panel([])
      .setActions([visitTo(dealList, [], () => ({ text: 'Mine', filters: { mine: true } }))])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node.actions, [
      {
        kind: 'visit',
        resource: 'deals',
        view: 'list',
        text: 'Mine',
        search: { f: { mine: 'true' } },
      },
    ])
  })
})
