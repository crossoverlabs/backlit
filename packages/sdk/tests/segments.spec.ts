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
import { segments } from '../src/builders/segments.ts'
import { defineFilters } from '../src/filter_bar.ts'
import { RequestContext } from '../src/request_context.ts'
import { filters } from '../src/builders/filters/factory.ts'
import {
  E_SEGMENTS_MANY,
  E_SEGMENTS_NOT_SELECT,
  E_SEGMENTS_ONE_FILTER,
  E_SEGMENTS_RESERVED_ALL,
} from '../src/errors.ts'

const request = { kind: 'view' as const, resource: 'issues', name: 'list' }

const STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'sent', label: 'Sent' },
] as const

const status = () => defineFilters([filters.select('status', STATUSES).setLabel('Status')])

test.group('Segments | node', () => {
  test('emit the filter with the state address, at the root scope', async ({ assert }) => {
    const node = await panel([segments(view('list', { status: status() }).state.status)])[RESOLVE](
      new RequestContext(request)
    )

    assert.deepEqual(node.slots.content, [
      {
        kind: 'segments',
        resource: 'issues',
        view: 'list',
        keyword: 'f',
        definesResult: true,
        dependsOnResult: false,
        filter: { kind: 'select', name: 'status', label: 'Status', options: [...STATUSES] },
      },
    ])
  })

  test('emit the zone scope when the binding is a zone binding', async ({ assert }) => {
    const owner = zone('issues', { status: status() }, () => table([]).setFields([]))

    const node = await panel([segments(owner.state.status)])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node.slots.content, [
      {
        kind: 'segments',
        resource: 'issues',
        view: 'list',
        zone: 'issues',
        keyword: 'f',
        definesResult: true,
        dependsOnResult: false,
        filter: { kind: 'select', name: 'status', label: 'Status', options: [...STATUSES] },
      },
    ])
  })

  test('carry the counts and labels of the request', async ({ assert }) => {
    const node = await panel([
      segments(view('list', { status: status() }).state.status, {
        counts: { all: 100, draft: 90, scheduled: 10 },
        labels: { all: 'All issues', draft: 'Drafts' },
      }),
    ])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node.slots.content, [
      {
        kind: 'segments',
        resource: 'issues',
        view: 'list',
        keyword: 'f',
        definesResult: true,
        dependsOnResult: false,
        filter: { kind: 'select', name: 'status', label: 'Status', options: [...STATUSES] },
        counts: { all: 100, draft: 90, scheduled: 10 },
        labels: { all: 'All issues', draft: 'Drafts' },
      },
    ])
  })
})

test.group('Segments | invalid structure', () => {
  test('refuse a declaration that holds more than one filter', async ({ assert }) => {
    const two = defineFilters([filters.select('status', STATUSES), filters.text('search')])

    await assert.rejects(
      () =>
        panel([segments(view('list', { two }).state.two as never)])[RESOLVE](
          new RequestContext(request)
        ),
      E_SEGMENTS_ONE_FILTER
    )
  })

  test('refuse a filter that is not a select', async ({ assert }) => {
    const search = defineFilters([filters.text('search')])

    await assert.rejects(
      () =>
        panel([segments(view('list', { search }).state.search)])[RESOLVE](
          new RequestContext(request)
        ),
      E_SEGMENTS_NOT_SELECT
    )
  })

  test('refuse a select of cardinality many', async ({ assert }) => {
    const many = defineFilters([filters.select('status', STATUSES).setCardinality('many')])

    await assert.rejects(
      () =>
        panel([segments(view('list', { many }).state.many as never)])[RESOLVE](
          new RequestContext(request)
        ),
      E_SEGMENTS_MANY
    )
  })

  test('refuse an option valued all', async ({ assert }) => {
    const reserved = defineFilters([
      filters.select('status', [{ value: 'all', label: 'Everything' }, ...STATUSES]),
    ])

    await assert.rejects(
      () =>
        panel([segments(view('list', { reserved }).state.reserved)])[RESOLVE](
          new RequestContext(request)
        ),
      E_SEGMENTS_RESERVED_ALL
    )
  })
})

test.group('Segments | types', () => {
  test('key the counts and labels by the declared option values and all', () => {
    const binding = view('list', { status: status() }).state.status

    segments(binding, { counts: { all: 1, draft: 2 }, labels: { sent: 'Delivered' } })

    // @ts-expect-error 'archived' is not a declared option
    segments(binding, { counts: { archived: 1 } })
  })

  test('refuse a declaration of more than one filter, or of a many select', () => {
    const two = defineFilters([filters.select('status', STATUSES), filters.text('search')])
    const many = defineFilters([filters.select('status', STATUSES).setCardinality('many')])

    // @ts-expect-error the declaration holds two filters
    segments(view('list', { two }).state.two)

    // @ts-expect-error the select takes many values
    segments(view('list', { many }).state.many)
  })
})
