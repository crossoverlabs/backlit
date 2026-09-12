/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import type { WidgetNode } from '@backlit/contract'

import { TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/factory.ts'
import { widget } from '../src/builders/widgets/widget.ts'

const subscribers = fields.number('subscribers', { label: 'Subscribers', format: 'integer' })

test.group('Widget stat', () => {
  test('emit the stat with the field node and the delta defaulted to absolute', ({ assert }) => {
    const node = widget().setStat({ value: 12_480, field: subscribers })[TO_NODE]()

    assert.deepEqual(node, {
      kind: 'widget',
      stat: {
        value: 12_480,
        field: { kind: 'number', name: 'subscribers', label: 'Subscribers', format: 'integer' },
        delta: 'absolute',
      },
    } satisfies WidgetNode)
  })

  test('carry the prior, the delta, the tone, and the description', ({ assert }) => {
    const node = widget()
      .setStat({
        value: 12_480,
        field: subscribers,
        prior: 11_900,
        delta: 'percent',
        tone: 'success',
        description: 'As of 09:41',
        descriptionIcon: 'trending-up',
      })
      [TO_NODE]()

    assert.deepEqual(node.stat, {
      value: 12_480,
      field: { kind: 'number', name: 'subscribers', label: 'Subscribers', format: 'integer' },
      prior: 11_900,
      delta: 'percent',
      tone: 'success',
      description: 'As of 09:41',
      descriptionIcon: 'trending-up',
    })
  })

  test('coerce a numeric string through the field, as a row value would', ({ assert }) => {
    const node = widget()
      .setStat({
        value: '12480' as unknown as number,
        field: subscribers,
        prior: '11900' as unknown as number,
      })
      [TO_NODE]()

    assert.strictEqual(node.stat?.value, 12_480)
    assert.strictEqual(node.stat?.prior, 11_900)
  })

  test('carry a currency field with its code', ({ assert }) => {
    const revenue = fields.number('revenue', { format: 'currency', currency: 'INR' })
    const node = widget().setStat({ value: 1_240_000, field: revenue })[TO_NODE]()

    assert.deepEqual(node.stat?.field, {
      kind: 'number',
      name: 'revenue',
      label: '',
      format: 'currency',
      currency: 'INR',
    })
    assert.strictEqual(node.stat?.value, 1_240_000)
  })

  test('refuse a currency field with no code', ({ assert }) => {
    const revenue = fields.number('revenue', { format: 'currency' })

    assert.throws(
      () => widget().setStat({ value: 1_240_000, field: revenue })[TO_NODE](),
      'The stat field "revenue" is a currency with no code. Set `currency` on the field.'
    )
  })

  test('refuse a field that is not a number field', ({ assert }) => {
    const name = fields.text('name') as unknown as typeof subscribers

    assert.throws(
      () => widget().setStat({ value: 1, field: name })[TO_NODE](),
      'The stat field "name" is a text field. A stat takes a number field.'
    )
  })

  test('replace the stat on a second call', ({ assert }) => {
    const node = widget()
      .setStat({ value: 1, field: subscribers, tone: 'danger' })
      .setStat({ value: 2, field: subscribers })
      [TO_NODE]()

    assert.deepEqual(node.stat, {
      value: 2,
      field: { kind: 'number', name: 'subscribers', label: 'Subscribers', format: 'integer' },
      delta: 'absolute',
    })
  })
})

test.group('Widget', () => {
  test('emit a widget node with nothing but its kind', ({ assert }) => {
    const node = widget()[TO_NODE]()

    assert.deepEqual(node, { kind: 'widget' })
  })

  test('carry the whole context flat', ({ assert }) => {
    const node = widget()
      .setTitle('Subscribers', { icon: 'customers' })
      .setDescription('Last 30 days')
      .setFootnote('Trending up this month', { icon: 'trending-up', tone: 'success' })
      .setCaption('Compared with the 30 days before')
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'widget',
      title: 'Subscribers',
      titleIcon: 'customers',
      description: 'Last 30 days',
      footnote: 'Trending up this month',
      footnoteIcon: 'trending-up',
      footnoteTone: 'success',
      caption: 'Compared with the 30 days before',
    } satisfies WidgetNode)
  })

  test('leave the companions off when only the text was given', ({ assert }) => {
    const node = widget().setTitle('Subscribers').setFootnote('Flat this month')[TO_NODE]()

    assert.deepEqual(node, {
      kind: 'widget',
      title: 'Subscribers',
      footnote: 'Flat this month',
    })
  })

  test('replace the footnote and its companions on a second call', ({ assert }) => {
    const node = widget()
      .setFootnote('Trending up', { icon: 'trending-up', tone: 'success' })
      .setFootnote('Flat')
      [TO_NODE]()

    assert.deepEqual(node, { kind: 'widget', footnote: 'Flat' })
  })
})
