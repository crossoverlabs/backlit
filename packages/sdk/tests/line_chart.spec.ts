/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { charts } from '../src/builders/charts/factory.ts'
import {
  E_LINE_CHART_SERIES_NOT_NUMBER,
  E_LINE_CHART_WITHOUT_SERIES,
  E_LINE_CHART_WITHOUT_X,
} from '../src/errors.ts'
import { ORG_LINK, ORG_LINK_NODE, viewContext } from './helpers.ts'

const ctx = viewContext({ resource: 'dashboard', name: 'home', params: [] })

test.group('Line chart | structure', () => {
  test('emit a line chart with its x field, its series, and its options', ({ assert }) => {
    const node = charts
      .line([
        { day: '2026-09-01', revenue: '120.5', refunds: 10 },
        { day: '2026-09-02', revenue: 80, refunds: 0 },
      ])
      .setFields({
        x: fields.date('day', { label: 'Day', precision: 'day' }),
        series: [
          fields.number('revenue', { label: 'Revenue', format: 'currency', currency: 'USD' }),
          fields.number('refunds', { label: 'Refunds', format: 'currency', currency: 'USD' }),
        ],
      })
      .setOptions({ curveType: 'monotone', showLegend: false })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'line',
      fields: {
        x: { kind: 'date', name: 'day', label: 'Day', precision: 'day' },
        series: [
          {
            kind: 'number',
            name: 'revenue',
            label: 'Revenue',
            format: 'currency',
            currency: 'USD',
          },
          {
            kind: 'number',
            name: 'refunds',
            label: 'Refunds',
            format: 'currency',
            currency: 'USD',
          },
        ],
      },
      options: { curveType: 'monotone', showLegend: false },
      data: [
        { day: '2026-09-01', revenue: 120.5, refunds: 10 },
        { day: '2026-09-02', revenue: 80, refunds: 0 },
      ],
    })
  })

  test('take one series without an array and leave empty options off', ({ assert }) => {
    const node = charts
      .line([{ month: 'Jan', count: 3 }])
      .setFields({ x: fields.text('month'), series: fields.number('count') })
      .setOptions({})
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'line',
      fields: {
        x: { kind: 'text', name: 'month', label: '' },
        series: [{ kind: 'number', name: 'count', label: '' }],
      },
      data: [{ month: 'Jan', count: 3 }],
    })
  })

  test('hoist the point click once and reference it from every row', ({ assert }) => {
    const node = charts
      .line([{ id: '7', month: 'Jan', count: 3 }])
      .setFields({ x: fields.text('month'), series: fields.number('count') })
      .onClick(ORG_LINK)
      [TO_NODE](ctx)

    assert.deepEqual(node.targets, [ORG_LINK_NODE])
    assert.deepEqual(node.data, [{ month: 'Jan', count: 3, $click: { target: 0, args: ['7'] } }])
  })
})

test.group('Line chart | limits', () => {
  test('refuse a line chart without an x field', ({ assert }) => {
    assert.throws(() => charts.line([])[TO_NODE](ctx), new E_LINE_CHART_WITHOUT_X().message)
  })

  test('refuse a line chart without a series', ({ assert }) => {
    assert.throws(
      () =>
        charts
          .line([])
          .setFields({ x: fields.text('month'), series: [] })
          [TO_NODE](ctx),
      new E_LINE_CHART_WITHOUT_SERIES().message
    )
  })

  test('refuse a series that is not a number field', ({ assert }) => {
    assert.throws(
      () =>
        charts
          .line([])
          .setFields({
            x: fields.text('month'),
            series: [fields.text('note') as never],
          })
          [TO_NODE](ctx),
      new E_LINE_CHART_SERIES_NOT_NUMBER(['note', 'text']).message
    )
  })
})
