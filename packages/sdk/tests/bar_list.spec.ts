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
  test('emit a bar-list chart with its label, its value, and its options', ({ assert }) => {
    const node = charts
      .barList([
        { stage: 'inquiry', value: '2718.5' },
        { stage: 'offer', value: '2256' },
      ])
      .setFields({
        label: fields.enum('stage', stages, { label: 'Stage' }),
        value: fields.number('value', {
          label: 'Value',
          format: 'currency',
          currency: 'INR',
        }),
      })
      .setOptions({ sortOrder: 'none' })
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
        value: {
          kind: 'number',
          name: 'value',
          label: 'Value',
          format: 'currency',
          currency: 'INR',
        },
      },
      options: { sortOrder: 'none' },
      data: [
        { stage: 'inquiry', value: 2718.5 },
        { stage: 'offer', value: 2256 },
      ],
    })
  })

  test('leave the options and the targets off when none is set', ({ assert }) => {
    const node = charts
      .barList([{ source: 'web', count: 3 }])
      .setFields({ label: fields.text('source'), value: fields.number('count') })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'bar-list',
      fields: {
        label: { kind: 'text', name: 'source', label: '' },
        value: { kind: 'number', name: 'count', label: '' },
      },
      data: [{ source: 'web', count: 3 }],
    })
  })

  test('leave empty options off', ({ assert }) => {
    const node = charts
      .barList([{ source: 'web', count: 3 }])
      .setFields({ label: fields.text('source'), value: fields.number('count') })
      .setOptions({})
      [TO_NODE](ctx)

    assert.notProperty(node, 'options')
  })

  test('give each row the colour that the callback reads from it', ({ assert }) => {
    const node = charts
      .barList([
        { source: 'form', count: 3 },
        { source: 'manual', count: 2 },
        { source: 'api', count: 1 },
      ])
      .setFields({ label: fields.text('source'), value: fields.number('count') })
      .setColor((row) => (row.source === 'form' ? 1 : row.source === 'manual' ? 3 : undefined))
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [
      { source: 'form', count: 3, $color: 1 },
      { source: 'manual', count: 2, $color: 3 },
      { source: 'api', count: 1 },
    ])
  })

  test('give every row the one colour', ({ assert }) => {
    const node = charts
      .barList([{ source: 'form', count: 3 }])
      .setFields({ label: fields.text('source'), value: fields.number('count') })
      .setColor(4)
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ source: 'form', count: 3, $color: 4 }])
  })

  test('hoist the bar click once and reference it from every row', ({ assert }) => {
    const node = charts
      .barList([{ id: '7', name: 'Acme', count: 3 }])
      .setFields({ label: fields.text('name'), value: fields.number('count') })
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
          .setFields({ label: fields.text('name'), value: undefined as never })
          [TO_NODE](ctx),
      new E_BAR_LIST_WITHOUT_VALUE().message
    )
  })

  test('refuse a value that is not a number field', ({ assert }) => {
    assert.throws(
      () =>
        charts
          .barList([])
          .setFields({ label: fields.text('name'), value: fields.text('count') as never })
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
      .setFields({ label: fields.text('name'), value: fields.number('count') })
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
        .setFields({ label: fields.text('name'), value: fields.number('count') })
        [TO_NODE](ctx)
    ).toExtend<BarListChart>()
  })
})
