/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { CategoryBarChart } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { charts } from '../src/builders/charts/factory.ts'
import { widget } from '../src/builders/widgets/widget.ts'
import { E_CATEGORY_BAR_VALUE_NOT_NUMBER, E_CATEGORY_BAR_WITHOUT_VALUES } from '../src/errors.ts'
import { captureDefects, viewContext } from './helpers.ts'

const ctx = viewContext({ resource: 'dashboard', name: 'home', params: [] })

test.group('Category bar | structure', () => {
  test('emit a category-bar chart with its values, its options, and its record', ({ assert }) => {
    const node = charts
      .categoryBar({ sent: 3820, queued: '940', bounced: 240, openRate: 0.48 })
      .setFields({
        values: [
          fields.number('sent', { label: 'Sent', format: 'integer' }),
          fields.number('queued', { label: 'Queued', format: 'integer' }),
          fields.number('bounced', { label: 'Bounced', format: 'integer' }),
        ],
      })
      .setOptions({
        showLabels: false,
        legendLayout: 'horizontal',
        marker: { value: 4200, tooltip: '4,200 processed' },
      })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'category-bar',
      fields: {
        values: [
          { kind: 'number', name: 'sent', label: 'Sent', format: 'integer' },
          { kind: 'number', name: 'queued', label: 'Queued', format: 'integer' },
          { kind: 'number', name: 'bounced', label: 'Bounced', format: 'integer' },
        ],
      },
      options: {
        showLabels: false,
        legendLayout: 'horizontal',
        marker: { value: 4200, tooltip: '4,200 processed' },
      },
      data: { sent: 3820, queued: 940, bounced: 240 },
    })
  })

  test('leave the options off when none is set, and keep a value of zero', ({ assert }) => {
    const node = charts
      .categoryBar({ sent: 12, bounced: 0 })
      .setFields({ values: [fields.number('sent'), fields.number('bounced')] })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'category-bar',
      fields: {
        values: [
          { kind: 'number', name: 'sent', label: '' },
          { kind: 'number', name: 'bounced', label: '' },
        ],
      },
      data: { sent: 12, bounced: 0 },
    })
  })

  test('leave empty options off', ({ assert }) => {
    const node = charts
      .categoryBar({ sent: 12 })
      .setFields({ values: [fields.number('sent')] })
      .setOptions({})
      [TO_NODE](ctx)

    assert.notProperty(node, 'options')
  })

  test('build under the widget with the request context', ({ assert }) => {
    const node = widget()
      .setTitle('Emails')
      .setChart(charts.categoryBar({ sent: 12 }).setFields({ values: [fields.number('sent')] }))
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'widget',
      title: 'Emails',
      chart: {
        kind: 'category-bar',
        fields: { values: [{ kind: 'number', name: 'sent', label: '' }] },
        data: { sent: 12 },
      },
    })
  })
})

test.group('Category bar | limits', () => {
  test('refuse a category bar without values', ({ assert }) => {
    assert.throws(
      () => charts.categoryBar({})[TO_NODE](ctx),
      new E_CATEGORY_BAR_WITHOUT_VALUES().message
    )
    assert.throws(
      () => charts.categoryBar({}).setFields({ values: [] })[TO_NODE](ctx),
      new E_CATEGORY_BAR_WITHOUT_VALUES().message
    )
  })

  test('refuse a value that is not a number field', ({ assert }) => {
    assert.throws(
      () =>
        charts
          .categoryBar({})
          .setFields({ values: [fields.text('sent') as never] })
          [TO_NODE](ctx),
      new E_CATEGORY_BAR_VALUE_NOT_NUMBER(['sent', 'text']).message
    )
  })
})

test.group('Category bar | defect reporting', () => {
  test('report a value that does not convert, and leave it off the record', ({ assert }) => {
    const { defects, reporter } = captureDefects()

    const node = charts
      .categoryBar({ sent: 12, bounced: 'few' })
      .setFields({ values: [fields.number('sent'), fields.number('bounced')] })
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.lengthOf(defects, 1)
    assert.deepInclude(defects[0]!, { index: 0, field: 'bounced', kind: 'number', value: 'few' })
    assert.deepEqual(node.data, { sent: 12 })
  })
})

test.group('Category bar | types', () => {
  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(
      charts
        .categoryBar({ sent: 12 })
        .setFields({ values: [fields.number('sent')] })
        [TO_NODE](ctx)
    ).toExtend<CategoryBarChart>()
  })
})
