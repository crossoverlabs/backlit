/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { SparkAreaChart } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { charts } from '../src/builders/charts/factory.ts'
import {
  E_SPARK_AREA_CHART_SERIES_NOT_NUMBER,
  E_SPARK_AREA_CHART_WITHOUT_SERIES,
  E_SPARK_AREA_CHART_WITHOUT_X,
} from '../src/errors.ts'
import { captureDefects, viewContext } from './helpers.ts'

const ctx = viewContext({ resource: 'dashboard', name: 'home', params: [] })

test.group('Spark area chart | structure', () => {
  test('emit a spark-area chart with its fields, its options, and its rows', ({ assert }) => {
    const node = charts
      .sparkArea([
        { day: '2026-09-01', active: 4120, sent: '3980' },
        { day: '2026-09-02', active: 4180, sent: '4010' },
      ])
      .setFields({
        x: fields.date('day', { label: 'Day', precision: 'day' }),
        series: [
          fields.number('active', { label: 'Active', format: 'integer' }),
          fields.number('sent', { label: 'Sent', format: 'integer' }),
        ],
      })
      .setOptions({ fill: 'solid', curveType: 'monotone', autoMinValue: true })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'spark-area',
      fields: {
        x: { kind: 'date', name: 'day', label: 'Day', precision: 'day' },
        series: [
          { kind: 'number', name: 'active', label: 'Active', format: 'integer' },
          { kind: 'number', name: 'sent', label: 'Sent', format: 'integer' },
        ],
      },
      options: { fill: 'solid', curveType: 'monotone', autoMinValue: true },
      data: [
        { day: '2026-09-01', active: 4120, sent: 3980 },
        { day: '2026-09-02', active: 4180, sent: 4010 },
      ],
    })
  })

  test('take one series without an array, and leave the options off', ({ assert }) => {
    const node = charts
      .sparkArea([{ day: 1, count: 3 }])
      .setFields({ x: fields.number('day'), series: fields.number('count') })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'spark-area',
      fields: {
        x: { kind: 'number', name: 'day', label: '' },
        series: [{ kind: 'number', name: 'count', label: '' }],
      },
      data: [{ day: 1, count: 3 }],
    })
  })

  test('leave empty options off', ({ assert }) => {
    const node = charts
      .sparkArea([{ day: 1, count: 3 }])
      .setFields({ x: fields.number('day'), series: fields.number('count') })
      .setOptions({})
      [TO_NODE](ctx)

    assert.notProperty(node, 'options')
  })

  test('keep the rows in the order they come', ({ assert }) => {
    const node = charts
      .sparkArea([
        { day: 3, count: 1 },
        { day: 1, count: 2 },
      ])
      .setFields({ x: fields.number('day'), series: fields.number('count') })
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [
      { day: 3, count: 1 },
      { day: 1, count: 2 },
    ])
  })
})

test.group('Spark area chart | limits', () => {
  test('refuse a chart without an x field', ({ assert }) => {
    assert.throws(
      () => charts.sparkArea([])[TO_NODE](ctx),
      new E_SPARK_AREA_CHART_WITHOUT_X().message
    )
  })

  test('refuse a chart without a series', ({ assert }) => {
    assert.throws(
      () =>
        charts
          .sparkArea([])
          .setFields({ x: fields.number('day'), series: [] })
          [TO_NODE](ctx),
      new E_SPARK_AREA_CHART_WITHOUT_SERIES().message
    )
  })

  test('refuse a series that is not a number field', ({ assert }) => {
    assert.throws(
      () =>
        charts
          .sparkArea([])
          .setFields({ x: fields.number('day'), series: fields.text('count') as never })
          [TO_NODE](ctx),
      new E_SPARK_AREA_CHART_SERIES_NOT_NUMBER(['count', 'text']).message
    )
  })
})

test.group('Spark area chart | defect reporting', () => {
  test('report a value that does not convert with row context', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    const node = charts
      .sparkArea([{ day: 1, count: 'many' }])
      .setFields({ x: fields.number('day'), series: fields.number('count') })
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'count', kind: 'number', value: 'many' })
    assert.deepEqual(node.data, [{ day: 1 }])
  })
})

test.group('Spark area chart | types', () => {
  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(
      charts
        .sparkArea([{ day: 1, count: 3 }])
        .setFields({ x: fields.number('day'), series: fields.number('count') })
        [TO_NODE](ctx)
    ).toExtend<SparkAreaChart>()
  })
})
