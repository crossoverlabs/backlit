/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { FormFieldsNode, FormNode } from '@backlit/contract'

import { panel } from '../src/builders/panel.ts'
import { group } from '../src/builders/group.ts'
import { defineResource } from '../src/resource.ts'
import { RequestContext } from '../src/request_context.ts'
import { form } from '../src/builders/form.ts'
import { submitTo } from '../src/builders/action_target.ts'
import { table } from '../src/builders/table.ts'
import { RESOLVE, TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { E_NESTED_FORM } from '../src/errors.ts'
import { captureDefects, ROLE_OPTIONS, stubSchema } from './helpers.ts'

/**
 * The resource and action most specs below share. The schema's input is wider
 * than the resource on purpose: `channel` exists only in the schema, which is
 * the confirm-password case [[0083]] licenses.
 */
function makeOrder() {
  const orders = defineResource('orders', [
    fields.text('taxId'),
    fields.text('notes', { inputVariant: 'textarea' }),
    fields.enum('role', ROLE_OPTIONS, { inputVariant: 'select' }),
    fields.number('quantity'),
    fields.date('placedAt'),
    fields.group('address', [fields.text('line1'), fields.text('city')], { label: 'Address' }),
  ])

  const schema = stubSchema<{
    taxId: string
    notes: string
    role: string
    quantity: number
    placedAt: string
    address: { line1: string; city: string }
    channel: string
  }>()

  const place = orders.action('place', schema).use(() => {})
  return { orders, place }
}

const ctx = () => new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'create' })

test.group('Form | structure', () => {
  test('emit a form node naming its action, with field blocks where they were placed', async ({
    assert,
  }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)

    formBuilder.setContent([
      panel([formBuilder.fields(...orders.pick('taxId', 'notes'))]).setTitle('Customer'),
      formBuilder.fields(...orders.pick('role')),
    ])

    assert.deepEqual(await formBuilder[RESOLVE](ctx()), {
      kind: 'form',
      target: { resource: 'orders', action: 'place' },
      slots: {
        content: [
          {
            kind: 'panel',
            title: 'Customer',
            slots: {
              content: [
                {
                  kind: 'form-fields',
                  fields: [
                    { kind: 'text', name: 'taxId', label: '' },
                    { kind: 'text', name: 'notes', label: '', inputVariant: 'textarea' },
                  ],
                },
              ],
            },
          },
          {
            kind: 'form-fields',
            fields: [
              {
                kind: 'enum',
                name: 'role',
                label: '',
                options: ROLE_OPTIONS,
                inputVariant: 'select',
              },
            ],
          },
        ],
      },
    })
  })

  test('carry peers on the block that declared them, and nothing when none were', async ({
    assert,
  }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)

    formBuilder.setContent([
      formBuilder.fields(...orders.pick('taxId', 'notes')).peers(['taxId', 'notes']),
      formBuilder.fields(...orders.pick('quantity')),
    ])

    assert.deepEqual(await formBuilder[RESOLVE](ctx()), {
      kind: 'form',
      target: { resource: 'orders', action: 'place' },
      slots: {
        content: [
          {
            kind: 'form-fields',
            fields: [
              { kind: 'text', name: 'taxId', label: '' },
              { kind: 'text', name: 'notes', label: '', inputVariant: 'textarea' },
            ],
            peers: [['taxId', 'notes']],
          },
          {
            kind: 'form-fields',
            fields: [{ kind: 'number', name: 'quantity', label: '' }],
          },
        ],
      },
    })
  })

  test('carry the control wording only when it was set', async ({ assert }) => {
    const { place } = makeOrder()

    assert.deepEqual(await form(place)[RESOLVE](ctx()), {
      kind: 'form',
      target: { resource: 'orders', action: 'place' },
      slots: { content: [] },
    })

    assert.deepEqual(
      await form(place)
        .setSubmitAction({ label: 'Place order' })
        .setClearAction({ label: 'Start over' })
        [RESOLVE](ctx()),
      {
        kind: 'form',
        target: { resource: 'orders', action: 'place' },
        submit: { label: 'Place order' },
        clear: { label: 'Start over' },
        slots: { content: [] },
      }
    )
  })

  test('emit nodes assignable to the contract types', async ({ expectTypeOf }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)

    expectTypeOf(await formBuilder[RESOLVE](ctx())).toExtend<FormNode>()
    expectTypeOf(
      formBuilder.fields(...orders.pick('taxId'))[TO_NODE](ctx())
    ).toExtend<FormFieldsNode>()
  })
})

test.group('Form | initial values', () => {
  test('remap each initial value to its field kind, wherever its block was placed', async ({
    assert,
  }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)

    formBuilder
      .setContent([
        panel([formBuilder.fields(...orders.pick('placedAt'))]),
        formBuilder.fields(...orders.pick('quantity')),
      ])
      .withInitialData({ placedAt: new Date(0), quantity: '2' })

    assert.deepEqual(await formBuilder[RESOLVE](ctx()), {
      kind: 'form',
      target: { resource: 'orders', action: 'place' },
      initial: { placedAt: '1970-01-01T00:00:00.000Z', quantity: 2 },
      slots: {
        content: [
          {
            kind: 'panel',
            slots: {
              content: [
                {
                  kind: 'form-fields',
                  fields: [{ kind: 'date', name: 'placedAt', label: '' }],
                },
              ],
            },
          },
          {
            kind: 'form-fields',
            fields: [{ kind: 'number', name: 'quantity', label: '' }],
          },
        ],
      },
    })
  })

  test('remap a group nested at its own key, the shape it submits in', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)

    formBuilder
      .setContent([formBuilder.fields(...orders.pick('address'))])
      .withInitialData({ address: { line1: 12, city: 'London' } })

    assert.deepEqual(await formBuilder[RESOLVE](ctx()), {
      kind: 'form',
      target: { resource: 'orders', action: 'place' },
      initial: { address: { line1: '12', city: 'London' } },
      slots: {
        content: [
          {
            kind: 'form-fields',
            fields: [
              {
                kind: 'group',
                name: 'address',
                label: 'Address',
                fields: [
                  { kind: 'text', name: 'line1', label: '' },
                  { kind: 'text', name: 'city', label: '' },
                ],
              },
            ],
          },
        ],
      },
    })
  })

  test('pass a key with no field on screen through untouched', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)

    formBuilder
      .setContent([formBuilder.fields(...orders.pick('taxId'))])
      .withInitialData({ taxId: 'ABCDE1234F', channel: 'web' })

    const node = await formBuilder[RESOLVE](ctx())

    assert.deepEqual(node.initial, { taxId: 'ABCDE1234F', channel: 'web' })
  })

  test('leave a block that was never placed out of remapping entirely', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)

    formBuilder.fields(...orders.pick('quantity'))
    formBuilder
      .setContent([formBuilder.fields(...orders.pick('taxId'))])
      .withInitialData({ quantity: '2' })

    const node = await formBuilder[RESOLVE](ctx())

    assert.deepEqual(node.initial, { quantity: '2' })
  })

  test('report a value that cannot remap and leave its key off', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const { defects, reporter } = captureDefects()
    const formBuilder = form(place)

    formBuilder
      .setContent([formBuilder.fields(...orders.pick('quantity', 'taxId'))])
      .withInitialData({ quantity: 'a lot', taxId: 'ABCDE1234F' })
      .onDefect(reporter)

    const node = await formBuilder[RESOLVE](ctx())

    assert.deepEqual(node.initial, { taxId: 'ABCDE1234F' })
    assert.deepEqual(defects, [
      {
        field: 'quantity',
        kind: 'number',
        value: 'a lot',
        reason: 'expected a number, got "a lot"',
      },
    ])
  })

  test('emit no initial at all when none was set', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)
    formBuilder.setContent([formBuilder.fields(...orders.pick('taxId'))])

    assert.notProperty(await formBuilder[RESOLVE](ctx()), 'initial')
  })

  test('remap from the raw values again on a second resolve', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)

    formBuilder
      .setContent([formBuilder.fields(...orders.pick('quantity'))])
      .withInitialData({ quantity: '2' })

    const first = await formBuilder[RESOLVE](ctx())
    const second = await formBuilder[RESOLVE](ctx())

    assert.deepEqual(first.initial, { quantity: 2 })
    assert.deepEqual(second.initial, { quantity: 2 })
  })
})

/*
 * These assert on types rather than values, so what proves them is `tsc
 * --noEmit` over this file, not the run. The `@ts-expect-error` cases fail the
 * typecheck if the line they precede ever starts compiling — they are the half
 * that catches the binding being loosened by accident.
 */
test.group('Form | the schema binding', () => {
  test('accept a field only when the action input has its name', ({ assert }) => {
    const orders = defineResource('orders', [fields.text('taxId'), fields.text('shipCity')])
    const place = orders
      .action('place', stubSchema<{ taxId: string; channel: string }>())
      .use(() => {})
    const formBuilder = form(place)

    formBuilder.fields(...orders.pick('taxId'))

    // @ts-expect-error 'shipCity' is a resource field but not in the action's input
    formBuilder.fields(...orders.pick('shipCity'))

    assert.isTrue(true)
  })

  test('accept a field the schema alone licenses, with no resource behind it', ({ assert }) => {
    const users = defineResource('users', [fields.text('password')])
    const register = users
      .action('register', stubSchema<{ password: string; confirmPassword: string }>())
      .use(() => {})
    const formBuilder = form(register)

    formBuilder.fields(...users.pick('password'), fields.text('confirmPassword'))

    // @ts-expect-error 'rememberMe' is in neither the schema nor the resource
    formBuilder.fields(fields.text('rememberMe'))

    assert.isTrue(true)
  })

  test('check initial keys against the action input', ({ assert }) => {
    const { place } = makeOrder()
    const formBuilder = form(place)

    formBuilder.withInitialData({ taxId: 'ABCDE1234F', channel: 'web' })

    // @ts-expect-error 'shipCity' is not in the action's input
    formBuilder.withInitialData({ shipCity: 'Mumbai' })

    assert.isTrue(true)
  })

  test('check row names against the fields the block holds', ({ assert }) => {
    const { orders, place } = makeOrder()
    const formBuilder = form(place)

    formBuilder.fields(...orders.pick('taxId', 'notes')).peers(['taxId', 'notes'])

    // @ts-expect-error 'role' is in the action's input but not in this block
    formBuilder.fields(...orders.pick('taxId', 'notes')).peers(['taxId', 'role'])

    assert.isTrue(true)
  })
})

test.group('Form | nesting', () => {
  test('reject a form inside a form', async ({ assert }) => {
    const { place } = makeOrder()
    const outer = form(place).setContent([form(place)])

    await assert.rejects(() => outer[RESOLVE](ctx()), E_NESTED_FORM)
  })

  test('reject a form nested through a group', async ({ assert }) => {
    const { place } = makeOrder()
    const outer = form(place).setContent([group([form(place)])])

    await assert.rejects(() => outer[RESOLVE](ctx()), E_NESTED_FORM)
  })

  test('allow action targets inside a form', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const outer = form(place).setContent([
      panel([]).setActions([submitTo(place, undefined, { text: 'Place order' })]),
      table([{ quantity: 2 }])
        .setFields(orders.pick('quantity'))
        .setRowActions([submitTo(place, undefined, { text: 'Place order' })]),
    ])

    const node = await outer[RESOLVE](ctx())
    const panelNode = node.slots.content[0]!
    const tableNode = node.slots.content[1]!

    assert.equal(panelNode.kind, 'panel')
    assert.equal(panelNode.kind === 'panel' ? panelNode.actions?.[0]?.kind : undefined, 'action')
    assert.equal(tableNode.kind, 'table')
    assert.equal(tableNode.kind === 'table' ? tableNode.targets?.[0]?.kind : undefined, 'action')
  })
})
