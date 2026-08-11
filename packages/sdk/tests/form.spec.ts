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
import { defineResource } from '../src/resource.ts'
import { RequestContext } from '../src/request_context.ts'
import { createForm } from '../src/builders/form.ts'
import { RESOLVE, TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { captureDefects, ROLE_OPTIONS, stubSchema } from './helpers.ts'

/**
 * The resource and action most specs below share. The schema's input is wider
 * than the resource on purpose: `channel` exists only in the schema, which is
 * the confirm-password case [[0083]] licenses.
 */
function makeOrder() {
  const orders = defineResource('orders', [
    fields.text('taxId'),
    fields.text('notes').useInputHint('textarea'),
    fields.enum('role', ROLE_OPTIONS).useInputHint('select'),
    fields.number('quantity'),
    fields.date('placedAt'),
    fields.group('address', [fields.text('line1'), fields.text('city')]).useLabel('Address'),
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

  const place = orders.action('place', schema, (ctx) => ctx.data)
  return { orders, place }
}

const ctx = () => new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'create' })

test.group('Form | structure', () => {
  test('emit a form node naming its action, with field blocks where they were placed', async ({
    assert,
  }) => {
    const { orders, place } = makeOrder()
    const form = createForm.for(place)

    form.useContent([
      panel([form.fields(...orders.pick('taxId', 'notes'))]).useTitle('Customer'),
      form.fields(...orders.pick('role')),
    ])

    assert.deepEqual(await form[RESOLVE](ctx()), {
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
                    { kind: 'text', name: 'notes', label: '', inputHint: 'textarea' },
                  ],
                },
              ],
            },
          },
          {
            kind: 'form-fields',
            fields: [
              { kind: 'enum', name: 'role', label: '', options: ROLE_OPTIONS, inputHint: 'select' },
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
    const form = createForm.for(place)

    form.useContent([
      form.fields(...orders.pick('taxId', 'notes')).peers(['taxId', 'notes']),
      form.fields(...orders.pick('quantity')),
    ])

    assert.deepEqual(await form[RESOLVE](ctx()), {
      kind: 'form',
      target: { resource: 'orders', action: 'place' },
      slots: {
        content: [
          {
            kind: 'form-fields',
            fields: [
              { kind: 'text', name: 'taxId', label: '' },
              { kind: 'text', name: 'notes', label: '', inputHint: 'textarea' },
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

    assert.deepEqual(await createForm.for(place)[RESOLVE](ctx()), {
      kind: 'form',
      target: { resource: 'orders', action: 'place' },
      slots: { content: [] },
    })

    assert.deepEqual(
      await createForm.for(place).useSubmit('Place order').useClear('Start over')[RESOLVE](ctx()),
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
    const form = createForm.for(place)

    expectTypeOf(await form[RESOLVE](ctx())).toExtend<FormNode>()
    expectTypeOf(form.fields(...orders.pick('taxId'))[TO_NODE]()).toExtend<FormFieldsNode>()
  })
})

test.group('Form | initial values', () => {
  test('coerce each initial value to its field kind, wherever its block was placed', async ({
    assert,
  }) => {
    const { orders, place } = makeOrder()
    const form = createForm.for(place)

    form
      .useContent([
        panel([form.fields(...orders.pick('placedAt'))]),
        form.fields(...orders.pick('quantity')),
      ])
      .useInitial({ placedAt: new Date(0), quantity: '2' })

    assert.deepEqual(await form[RESOLVE](ctx()), {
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

  test('coerce a group nested at its own key, the shape it submits in', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const form = createForm.for(place)

    form
      .useContent([form.fields(...orders.pick('address'))])
      .useInitial({ address: { line1: 12, city: 'London' } })

    assert.deepEqual(await form[RESOLVE](ctx()), {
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
    const form = createForm.for(place)

    form
      .useContent([form.fields(...orders.pick('taxId'))])
      .useInitial({ taxId: 'ABCDE1234F', channel: 'web' })

    const node = await form[RESOLVE](ctx())

    assert.deepEqual(node.initial, { taxId: 'ABCDE1234F', channel: 'web' })
  })

  test('leave a block that was never placed out of coercion entirely', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const form = createForm.for(place)

    form.fields(...orders.pick('quantity'))
    form.useContent([form.fields(...orders.pick('taxId'))]).useInitial({ quantity: '2' })

    const node = await form[RESOLVE](ctx())

    assert.deepEqual(node.initial, { quantity: '2' })
  })

  test('report a value that cannot coerce and leave its key off', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const { defects, reporter } = captureDefects()
    const form = createForm.for(place)

    form
      .useContent([form.fields(...orders.pick('quantity', 'taxId'))])
      .useInitial({ quantity: 'a lot', taxId: 'ABCDE1234F' })
      .onDefect(reporter)

    const node = await form[RESOLVE](ctx())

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
    const form = createForm.for(place)
    form.useContent([form.fields(...orders.pick('taxId'))])

    assert.notProperty(await form[RESOLVE](ctx()), 'initial')
  })

  test('coerce from the raw values again on a second resolve', async ({ assert }) => {
    const { orders, place } = makeOrder()
    const form = createForm.for(place)

    form.useContent([form.fields(...orders.pick('quantity'))]).useInitial({ quantity: '2' })

    const first = await form[RESOLVE](ctx())
    const second = await form[RESOLVE](ctx())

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
    const place = orders.action('place', stubSchema<{ taxId: string; channel: string }>(), () => {})
    const form = createForm.for(place)

    form.fields(...orders.pick('taxId'))

    // @ts-expect-error 'shipCity' is a resource field but not in the action's input
    form.fields(...orders.pick('shipCity'))

    assert.isTrue(true)
  })

  test('accept a field the schema alone licenses, with no resource behind it', ({ assert }) => {
    const users = defineResource('users', [fields.text('password')])
    const register = users.action(
      'register',
      stubSchema<{ password: string; confirmPassword: string }>(),
      () => {}
    )
    const form = createForm.for(register)

    form.fields(...users.pick('password'), fields.text('confirmPassword'))

    // @ts-expect-error 'rememberMe' is in neither the schema nor the resource
    form.fields(fields.text('rememberMe'))

    assert.isTrue(true)
  })

  test('check initial keys against the action input', ({ assert }) => {
    const { place } = makeOrder()
    const form = createForm.for(place)

    form.useInitial({ taxId: 'ABCDE1234F', channel: 'web' })

    // @ts-expect-error 'shipCity' is not in the action's input
    form.useInitial({ shipCity: 'Mumbai' })

    assert.isTrue(true)
  })

  test('check row names against the fields the block holds', ({ assert }) => {
    const { orders, place } = makeOrder()
    const form = createForm.for(place)

    form.fields(...orders.pick('taxId', 'notes')).peers(['taxId', 'notes'])

    // @ts-expect-error 'role' is in the action's input but not in this block
    form.fields(...orders.pick('taxId', 'notes')).peers(['taxId', 'role'])

    assert.isTrue(true)
  })
})
