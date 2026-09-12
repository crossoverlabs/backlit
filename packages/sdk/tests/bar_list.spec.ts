/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BarListChart } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { charts } from '../src/builders/charts/factory.ts'
import {
  E_BAR_LIST_VALUE_NOT_NUMBER,
  E_BAR_LIST_VALUES_OVERFULL,
  E_BAR_LIST_WITHOUT_LABEL,
  E_BAR_LIST_WITHOUT_VALUE,
} from '../src/errors.ts'
import { captureDefects, ORG_LINK, ORG_LINK_NODE, viewContext } from './helpers.ts'

const ctx = viewContext({ resource: 'dashboard', name: 'home', params: [] })

const stages = [
  { value: 'inquiry', label: 'Inquiry' },
  { value: 'offer', label: 'Offer', tone: 'info' },
] as const

test.group('Bar list | structure', () => {
  test('emit a bar-list chart with its label and values', ({ assert }) => {
    const node = charts
      .barList([
        { stage: 'inquiry', count: 10, value: '2718.5' },
        { stage: 'offer', count: 6, value: '2256' },
      ])
      .setFields({
        label: fields.enum('stage', stages, { label: 'Stage' }),
        values: [
          fields.number('value', {
            label: 'Value',
            format: 'currency',
            currency: 'INR',
          }),
          fields.number('count', { label: 'Deals', format: 'integer' }),
        ],
      })
      .setMax(5000)
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'bar-list',
      fields: {
        label: {
          kind: 'enum',
          name: 'stage',
          label: 'Stage',
          options: [
            { value: 'inquiry', label: 'Inquiry' },
            { value: 'offer', label: 'Offer', tone: 'info' },
          ],
        },
        values: [
          {
            kind: 'number',
            name: 'value',
            label: 'Value',
            format: 'currency',
            currency: 'INR',
          },
          { kind: 'number', name: 'count', label: 'Deals', format: 'integer' },
        ],
      },
      max: 5000,
      data: [
        { stage: 'inquiry', value: 2718.5, count: 10 },
        { stage: 'offer', value: 2256, count: 6 },
      ],
    })
  })

  test('take one value without an array', ({ assert }) => {
    const node = charts
      .barList([{ source: 'web', count: 3 }])
      .setFields({ label: fields.text('source'), values: fields.number('count') })
      [TO_NODE](ctx)

    assert.deepEqual(node.fields.values, [{ kind: 'number', name: 'count', label: '' }])
    assert.notProperty(node, 'max')
    assert.notProperty(node, 'targets')
  })

  test('hoist the bar click once and reference it from every row', ({ assert }) => {
    const node = charts
      .barList([{ id: '7', name: 'Acme', count: 3 }])
      .setFields({ label: fields.text('name'), values: fields.number('count') })
      .onClick(ORG_LINK)
      [TO_NODE](ctx)

    assert.deepEqual(node.targets, [ORG_LINK_NODE])
    assert.deepEqual(node.data, [{ name: 'Acme', count: 3, $click: { target: 0, args: ['7'] } }])
  })
})

test.group('Bar list | limits', () => {
  test('refuse a bar list without a label', ({ assert }) => {
    assert.throws(() => charts.barList([])[TO_NODE](ctx), new E_BAR_LIST_WITHOUT_LABEL().message)
  })

  test('refuse a bar list without a value', ({ assert }) => {
    assert.throws(
      () =>
        charts
          .barList([])
          .setFields({ label: fields.text('name'), values: [] })
          [TO_NODE](ctx),
      new E_BAR_LIST_WITHOUT_VALUE().message
    )
  })

  test('refuse more than four values', ({ assert }) => {
    assert.throws(
      () =>
        charts
          .barList([])
          .setFields({
            label: fields.text('name'),
            values: [
              fields.number('a'),
              fields.number('b'),
              fields.number('c'),
              fields.number('d'),
              fields.number('e'),
            ],
          })
          [TO_NODE](ctx),
      new E_BAR_LIST_VALUES_OVERFULL([4]).message
    )
  })

  test('refuse a value that is not a number field', ({ assert }) => {
    assert.throws(
      () =>
        charts
          .barList([])
          .setFields({ label: fields.text('name'), values: fields.text('count') as never })
          [TO_NODE](ctx),
      new E_BAR_LIST_VALUE_NOT_NUMBER(['count', 'text']).message
    )
  })
})

test.group('Bar list | defect reporting', () => {
  test('report a value that does not convert with row context', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    charts
      .barList([{ name: 'Acme', count: 'many' }])
      .setFields({ label: fields.text('name'), values: fields.number('count') })
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'count', kind: 'number', value: 'many' })
  })
})

test.group('Bar list | types', () => {
  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(
      charts
        .barList([{ name: 'Acme', count: 3 }])
        .setFields({ label: fields.text('name'), values: fields.number('count') })
        [TO_NODE](ctx)
    ).toExtend<BarListChart>()
  })
})
