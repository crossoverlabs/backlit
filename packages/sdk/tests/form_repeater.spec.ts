/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { FormRepeaterNode } from '@backlit/contract'

import { panel } from '../src/builders/panel.ts'
import { FormBuilder } from '../src/builders/form.ts'
import { fields } from '../src/builders/fields/main.ts'
import { RequestContext } from '../src/request_context.ts'
import { RESOLVE, TO_NODE } from '../src/symbols.ts'
import type { Defect } from '../src/types.ts'

type OrderInput = {
  customer: number
  lines: {
    quantity: number
    isGift: boolean
    giftNote?: string
    shipsOn?: string
  }[]
  contacts?: { email: string }[] | null
  note: string
}

const ctx = () => new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'create' })

function orderForm() {
  return new FormBuilder<OrderInput>('orders', 'place')
}

test.group('Form repeater | node', () => {
  test('emit the row template with everything that was set', ({ assert }) => {
    const form = orderForm()
    const repeater = form
      .repeater('lines', (row) => [
        fields.number('quantity', { label: 'Qty' }),
        fields.boolean('isGift', { label: 'Gift' }),
        fields.text('giftNote', { label: 'Gift note' }).revealWhen(row.when('isGift').equals(true)),
      ])
      .peers(['quantity', 'isGift'])
      .setRoles({ quantity: 'input' })
      .setAddAction({ label: 'Add line' })
      .setRemoveAction({ label: 'Remove' })
      .setRowTitle('Line')
      .setLimits({ min: 1, max: 20 })
      .revealWhen(form.when('customer').isFilled())

    form.fields(fields.number('customer'))

    assert.deepEqual(repeater[TO_NODE](ctx()), {
      kind: 'form-repeater',
      name: 'lines',
      fields: [
        { kind: 'number', name: 'quantity', label: 'Qty' },
        { kind: 'boolean', name: 'isGift', label: 'Gift' },
        {
          kind: 'text',
          name: 'giftNote',
          label: 'Gift note',
          reveal: {
            kind: 'condition-predicate',
            path: 'isGift',
            op: 'eq',
            right: { value: true },
          },
        },
      ],
      roles: { quantity: 'input' },
      peers: [['quantity', 'isGift']],
      add: { label: 'Add line' },
      remove: { label: 'Remove' },
      rowTitle: 'Line',
      limits: { min: 1, max: 20 },
      reveal: { kind: 'condition-predicate', path: 'customer', op: 'filled' },
    } satisfies FormRepeaterNode)
  })

  test('emit only the key and the template when nothing else was set', ({ assert }) => {
    const form = orderForm()
    const repeater = form.repeater('lines', [fields.number('quantity')])

    assert.deepEqual(repeater[TO_NODE](ctx()), {
      kind: 'form-repeater',
      name: 'lines',
      fields: [{ kind: 'number', name: 'quantity', label: '' }],
    })
  })

  test('sit inside a panel like any other block', async ({ assert }) => {
    const form = orderForm()
    form.setContent([panel([form.repeater('lines', [fields.number('quantity')])])])

    const node = await form[RESOLVE](ctx())
    const box = node.slots.content[0]

    assert.equal(box?.kind, 'panel')
    assert.deepEqual(box?.kind === 'panel' ? box.slots.content : [], [
      {
        kind: 'form-repeater',
        name: 'lines',
        fields: [{ kind: 'number', name: 'quantity', label: '' }],
      },
    ])
  })
})

test.group('Form repeater | initial rows', () => {
  test('remap each initial row through the row template', async ({ assert }) => {
    const form = orderForm()
    form.setContent([
      form.repeater('lines', [
        fields.number('quantity'),
        fields.boolean('isGift'),
        fields.date('shipsOn'),
      ]),
    ])
    form.withInitialData({
      customer: 3,
      lines: [
        { quantity: '2', isGift: false, shipsOn: '2026-09-02' },
        { quantity: 1, isGift: true },
      ],
    })

    const node = await form[RESOLVE](ctx())

    assert.deepEqual(node.initial, {
      customer: 3,
      lines: [
        { quantity: 2, isGift: false, shipsOn: '2026-09-02T00:00:00.000Z' },
        { quantity: 1, isGift: true },
      ],
    })
  })

  test('report a row value that cannot remap at its row path and leave it off', async ({
    assert,
  }) => {
    const defects: Defect[] = []
    const form = orderForm().onDefect((defect) => defects.push(defect))
    form.setContent([form.repeater('lines', [fields.number('quantity'), fields.date('shipsOn')])])
    form.withInitialData({
      lines: [
        { quantity: 1, shipsOn: '2026-09-02' },
        { quantity: 1, shipsOn: 'someday' },
      ],
    })

    const node = await form[RESOLVE](ctx())

    assert.deepEqual(node.initial, {
      lines: [{ quantity: 1, shipsOn: '2026-09-02T00:00:00.000Z' }, { quantity: 1 }],
    })
    assert.equal(defects.length, 1)
    assert.equal(defects[0]?.field, 'lines.1.shipsOn')
    assert.equal(defects[0]?.value, 'someday')
  })

  test('report an initial value that is not an array of rows and leave the key off', async ({
    assert,
  }) => {
    const defects: Defect[] = []
    const form = orderForm().onDefect((defect) => defects.push(defect))
    form.setContent([form.repeater('lines', [fields.number('quantity')])])
    form.withInitialData({ lines: { quantity: 1 }, note: 'keep me' })

    const node = await form[RESOLVE](ctx())

    assert.deepEqual(node.initial, { note: 'keep me' })
    assert.deepEqual(defects, [
      {
        field: 'lines',
        value: { quantity: 1 },
        reason: 'the initial value of a repeater must be an array of rows',
      },
    ])
  })
})

test.group('Form repeater | types', () => {
  test('bind only to a key holding an array of objects, optional or not', () => {
    const form = orderForm()

    form.repeater('lines', [fields.number('quantity')])
    form.repeater('contacts', [fields.text('email')])

    if (Date.now() < 0) {
      // @ts-expect-error a scalar key is not a repeater
      form.repeater('note', [])
      // @ts-expect-error the key does not exist
      form.repeater('items', [])
    }
  })

  test('check row field names and values against the row', () => {
    const form = orderForm()

    if (Date.now() < 0) {
      // @ts-expect-error the row has no such field
      form.repeater('lines', [fields.text('sku')])
      // @ts-expect-error the row holds a number at quantity
      form.repeater('lines', [fields.text('quantity')])
      // @ts-expect-error peers name only row fields
      form.repeater('lines', [fields.number('quantity')]).peers(['sku'])
      // @ts-expect-error the row composer types its paths from the row
      form.repeater('lines', (row) => [fields.number('quantity').revealWhen(row.when('sku'))])
    }
  })
})
