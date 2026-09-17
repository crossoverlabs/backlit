/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { ActionFormValue, ActionTarget, ActionTargetValue } from '@backlit/contract'

import { fields } from '../src/builders/fields/main.ts'
import { submitTo } from '../src/builders/action_target.ts'
import { defineResource } from '../src/resource.ts'
import { table } from '../src/builders/table.ts'
import { E_ACTION_TARGET_ARGS_MISMATCH, E_TARGET_ARG_UNDEFINED } from '../src/errors.ts'
import { TO_NODE } from '../src/symbols.ts'
import { toActionNodes } from '../src/utils.ts'
import { captureDefects, stubSchema, viewContext } from './helpers.ts'

function makeOrders() {
  const orders = defineResource('orders', [
    fields.text('id'),
    fields.number('amount'),
    fields.text('reason'),
  ])
  const refund = orders.action(
    'refund',
    ['id'],
    stubSchema<{ amount: number; reason: string }>(),
    () => {}
  )

  return { orders, refund }
}

const ctx = viewContext({ resource: 'orders', name: 'detail', params: ['id'] as const }, ['42'])

test.group('submitTo', () => {
  test('builds one complete fieldless form for a view action', ({ assert }) => {
    const { refund } = makeOrders()
    const [node] = toActionNodes(
      [submitTo(refund, ['42'], { text: 'Refund order', icon: 'undo' })],
      ctx
    )

    assert.deepEqual(node, {
      kind: 'action',
      text: 'Refund order',
      icon: 'undo',
      form: {
        kind: 'form',
        target: { resource: 'orders', action: 'refund', args: ['42'] },
        slots: { content: [] },
      },
    })
  })

  test('carries the intent and the primary flag to the node', ({ assert }) => {
    const { refund } = makeOrders()
    const [node] = toActionNodes(
      [submitTo(refund, ['42'], { text: 'Refund order', intent: 'destructive', primary: true })],
      ctx
    )

    assert.deepEqual(node, {
      kind: 'action',
      text: 'Refund order',
      intent: 'destructive',
      primary: true,
      form: {
        kind: 'form',
        target: { resource: 'orders', action: 'refund', args: ['42'] },
        slots: { content: [] },
      },
    })
  })

  test('puts only fixed fields in the dialog form', ({ assert }) => {
    const { orders, refund } = makeOrders()
    const [node] = toActionNodes(
      [
        submitTo(refund, ['42'], { text: 'Refund' })
          .withInitialData({ amount: '12.50', reason: 'Damaged' })
          .setDialog({
            title: 'Refund this order?',
            description: 'The payment will be returned.',
            submitLabel: 'Confirm refund',
          })
          .setFields(orders.pick('amount', 'reason')),
      ],
      ctx
    )

    assert.deepEqual(node, {
      kind: 'action',
      text: 'Refund',
      dialog: {
        title: 'Refund this order?',
        description: 'The payment will be returned.',
      },
      form: {
        kind: 'form',
        target: { resource: 'orders', action: 'refund', args: ['42'] },
        initial: { amount: 12.5, reason: 'Damaged' },
        submit: { label: 'Confirm refund' },
        slots: {
          content: [
            {
              kind: 'form-fields',
              fields: [
                { kind: 'number', name: 'amount', label: '' },
                { kind: 'text', name: 'reason', label: '' },
              ],
            },
          ],
        },
      },
    })
  })

  test('uses the source row as the table action form initial data', ({ assert }) => {
    const { orders, refund } = makeOrders()
    const node = table([{ id: 42, amount: '12.50', reason: 'Damaged', secret: 'no' }])
      .setFields(orders.pick('id', 'amount', 'reason'))
      .setRowActions([
        submitTo(refund, (row: { id: number }) => [row.id], { text: 'Refund' })
          .setDialog((row) => ({ title: `Refund order ${row.id}?`, submitLabel: 'Refund' }))
          .setFields(orders.pick('amount', 'reason')),
      ])
      [TO_NODE](ctx)

    assert.deepEqual(node.targets, [
      {
        kind: 'action',
        form: {
          kind: 'form',
          target: { resource: 'orders', action: 'refund' },
          slots: {
            content: [
              {
                kind: 'form-fields',
                fields: [
                  { kind: 'number', name: 'amount', label: '' },
                  { kind: 'text', name: 'reason', label: '' },
                ],
              },
            ],
          },
        },
      },
    ])
    assert.deepEqual(node.data, [
      {
        id: '42',
        amount: 12.5,
        reason: 'Damaged',
        $actions: [
          {
            target: 0,
            text: 'Refund',
            dialog: { title: 'Refund order 42?' },
            form: {
              target: { args: ['42'] },
              initial: { amount: 12.5, reason: 'Damaged' },
              submit: { label: 'Refund' },
            },
          },
        ],
      },
    ])
  })

  test('resolves action state before args and dialog data', ({ assert }) => {
    const { refund } = makeOrders()
    let argsCalls = 0
    let dialogCalls = 0
    const node = table([
      { id: '1', state: 'skip' },
      { id: '2', state: 'disabled' },
      { id: '3', state: 'active' },
    ])
      .setFields([fields.text('id'), fields.text('state')])
      .setRowActions([
        submitTo(
          refund,
          (row: { id: string; state: string }) => {
            argsCalls++
            return [row.id]
          },
          (row) => ({
            text: 'Refund',
            skip: row.state === 'skip',
            disabled: row.state === 'disabled',
          })
        ).setDialog((row) => {
          dialogCalls++
          return { title: `Refund ${row.id}?` }
        }),
      ])
      [TO_NODE](ctx)

    assert.equal(argsCalls, 1)
    assert.equal(dialogCalls, 1)
    assert.notProperty(node.data[0]!, '$actions')
    assert.deepEqual(node.data[1]!.$actions, [{ text: 'Refund', disabled: true }])
    assert.deepEqual(node.data[2]!.$actions, [
      {
        target: 0,
        text: 'Refund',
        dialog: { title: 'Refund 3?' },
        form: { target: { args: ['3'] } },
      },
    ])
  })

  test('does not emit a form registry entry when no row has an active action', ({ assert }) => {
    const { refund } = makeOrders()
    const node = table([
      { id: '1', state: 'skip' },
      { id: '2', state: 'disabled' },
    ])
      .setFields([fields.text('id'), fields.text('state')])
      .setRowActions([
        submitTo(
          refund,
          () => {
            throw new Error('args must not resolve')
          },
          (row: { state: string }) => ({
            text: 'Refund',
            skip: row.state === 'skip',
            disabled: row.state === 'disabled',
          })
        ).setDialog(() => {
          throw new Error('dialog must not resolve')
        }),
      ])
      [TO_NODE](ctx)

    assert.notProperty(node, 'targets')
    assert.notProperty(node.data[0]!, '$actions')
    assert.deepEqual(node.data[1]!.$actions, [{ text: 'Refund', disabled: true }])
  })

  test('emits only presentation for a disabled view action', ({ assert }) => {
    const { refund } = makeOrders()
    const [node] = toActionNodes(
      [
        submitTo(
          refund,
          () => {
            throw new Error('args must not resolve')
          },
          { text: 'Refund', disabled: true }
        ).setDialog(() => {
          throw new Error('dialog must not resolve')
        }),
      ],
      ctx
    )

    assert.deepEqual(node, { kind: 'action', text: 'Refund', disabled: true })
  })

  test('throws when an active action does not resolve its declared args', ({ assert }) => {
    const { refund } = makeOrders()
    const missingArgs = (() => undefined) as unknown as (row: { id: string }) => readonly [string]

    assert.throws(
      () =>
        table([{ id: '1' }])
          .setFields([fields.text('id')])
          .setRowActions([submitTo(refund, missingArgs)])
          [TO_NODE](ctx),
      E_ACTION_TARGET_ARGS_MISMATCH
    )
  })

  test('does not accept an args callback that can return undefined', () => {
    const { refund } = makeOrders()

    // @ts-expect-error An action args callback must always return its complete tuple.
    submitTo(refund, (_row: { id?: string }) => undefined, { text: 'Refund' })
  })

  test('does not accept an action thunk', () => {
    const { refund } = makeOrders()

    // @ts-expect-error submitTo is called inside a view resolver and takes the action directly.
    submitTo(() => refund, ['42'])
  })

  test('throws when one action arg resolves to undefined', ({ assert }) => {
    const { refund } = makeOrders()
    const undefinedArgs = (() => [undefined]) as unknown as (row: {
      id?: string
    }) => readonly [string]

    assert.throws(
      () =>
        table([{ id: '1' }])
          .setFields([fields.text('id')])
          .setRowActions([submitTo(refund, undefinedArgs, { text: 'Refund' })])
          [TO_NODE](ctx),
      E_TARGET_ARG_UNDEFINED
    )
  })

  test('does not expose setFields before setDialog', () => {
    const { orders, refund } = makeOrders()
    const target = submitTo(refund, ['42'], { text: 'Refund' })

    // @ts-expect-error Fixed fields require a dialog.
    target.setFields(orders.pick('amount'))
  })

  test('does not allow incomplete action protocol states', ({ assert }) => {
    // @ts-expect-error An enabled action must contain its form.
    const missingForm: ActionTarget = { kind: 'action', text: 'Refund' }

    const disabledWithForm: ActionTarget = {
      kind: 'action',
      text: 'Refund',
      disabled: true,
      form: {
        // @ts-expect-error A disabled action cannot contain a form.
        kind: 'form',
        target: { resource: 'orders', action: 'refund' },
        slots: { content: [] },
      },
    }

    // @ts-expect-error A disabled row value cannot contain form members.
    const disabledValueWithForm: ActionTargetValue = {
      disabled: true,
      form: { target: { args: ['42'] } },
    }

    // @ts-expect-error A row action target override must contain complete args.
    const incompleteTarget: ActionFormValue = { target: {} }

    void missingForm
    void disabledWithForm
    void disabledValueWithForm
    void incompleteTarget
    assert.isTrue(true)
  })

  test('preserves action field defect details and adds the row index', ({ assert }) => {
    const { orders, refund } = makeOrders()
    const { defects, reporter } = captureDefects()

    table([{ id: '42', amount: 'not a number' }])
      .setFields(orders.pick('id'))
      .setRowActions([
        submitTo(refund, (row: { id: string }) => [row.id], { text: 'Refund' })
          .setDialog({ title: 'Refund order?' })
          .setFields(orders.pick('amount')),
      ])
      .onDefect(reporter)
      [TO_NODE](ctx)

    assert.deepEqual(defects, [
      {
        index: 0,
        field: 'amount',
        kind: 'number',
        value: 'not a number',
        reason: 'expected a number, got "not a number"',
      },
    ])
  })

  test('makes the table row available to fixed field configuration', ({ assert }) => {
    const orders = defineResource('orders', [fields.number('amount')])
    const archive = orders.action('archive', stubSchema<{ amount: number }>(), () => {})

    const node = table([{ amount: 10, currency: 'USD' }])
      .setFields(orders.pick('amount'))
      .setRowActions([
        submitTo(archive, undefined, { text: 'Archive' })
          .setDialog((row: { currency: string }) => ({
            title: `Archive this ${row.currency} order?`,
          }))
          .setFields([
            fields
              .number('amount', { format: 'currency' })
              .configure((row) => ({ currency: row.currency })),
          ]),
      ])
      [TO_NODE](ctx)

    assert.deepEqual(node.data[0]!.$actions, [
      {
        target: 0,
        text: 'Archive',
        dialog: { title: 'Archive this USD order?' },
        form: { initial: { amount: { value: 10, currency: 'USD' } } },
      },
    ])
  })
})
