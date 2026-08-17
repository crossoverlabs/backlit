/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { EMIT_CONTEXT, lookupContext, stubSchema } from './helpers.ts'
import { defineResource } from '../src/resource.ts'
import { RequestContext } from '../src/request_context.ts'
import { form } from '../src/builders/form.ts'
import { E_DUPLICATE_LOOKUP } from '../src/errors.ts'
import { RESOLVE, TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { type FormFieldsBuilder } from '../src/builders/form_fields.ts'
import { type RefFieldBuilder } from '../src/builders/fields/ref.ts'
import { type LookupTarget, lookupVia } from '../src/builders/lookup_target.ts'

/**
 * The resource most specs below share: the one whose records are offered.
 */
function customersResource() {
  return defineResource('customers', [
    fields.text('id'),
    fields.text('name'),
    fields.text('avatar'),
    fields.number('rating'),
  ])
}

/**
 * A customers resource with its picker registered, since a lookup registers
 * on creation and most specs need both halves.
 */
function customersWithPicker() {
  const customers = customersResource()
  const picker = customers.lookup('picker', (_, lookup) => {
    return lookup.setFields(customers.pick('id', 'name')).withData([])
  })
  return { customers, picker }
}

test.group('Resource | lookup', () => {
  test('register a lookup and hand back its definition', ({ assert, expectTypeOf }) => {
    const { customers, picker } = customersWithPicker()

    assert.equal(picker.resource, 'customers')
    assert.equal(picker.name, 'picker')
    assert.strictEqual(customers.getLookup('picker'), picker)
    expectTypeOf(picker.resource).toEqualTypeOf<'customers'>()
    expectTypeOf(picker.name).toEqualTypeOf<'picker'>()
  })

  test('return undefined for a lookup that does not exist', ({ assert }) => {
    assert.isUndefined(customersResource().getLookup('nope'))
  })

  test('throw when two lookups share a name', ({ assert }) => {
    const { customers } = customersWithPicker()

    assert.throws(
      () => customers.lookup('picker', (_, lookup) => lookup),
      E_DUPLICATE_LOOKUP,
      'Duplicate lookup "picker" defined on resource "customers".'
    )
  })
})

test.group('LookupDefinition | resolve', () => {
  test('return the complete node with declared fields and remapped records', async ({ assert }) => {
    const customers = customersResource()
    const picker = customers.lookup('picker', (ctx, lookup) => {
      return lookup.setFields(customers.pick('id', 'name')).withData([
        { id: '1', name: `Acaia ${ctx.searchQuery}`, email: 'kept@off.the.wire' },
        { id: '2', name: 'Bonavita', rating: 4 },
      ])
    })

    assert.deepEqual(await picker.resolve(lookupContext(picker, 'coffee')), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [
          { kind: 'text', name: 'id', label: '' },
          { kind: 'text', name: 'name', label: '' },
        ],
        data: [
          { id: '1', name: 'Acaia coffee' },
          { id: '2', name: 'Bonavita' },
        ],
      },
    })
  })

  test('return data for an empty query', async ({ assert }) => {
    const customers = customersResource()
    const picker = customers.lookup('picker', (ctx, lookup) => {
      return lookup
        .setFields(customers.pick('id'))
        .withData(ctx.searchQuery === '' ? [{ id: 'first' }] : [])
    })

    assert.deepEqual(await picker.resolve(lookupContext(picker, '')), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [{ kind: 'text', name: 'id', label: '' }],
        data: [{ id: 'first' }],
      },
    })
  })

  test('carry field role selections', async ({ assert }) => {
    const customers = customersResource()
    const picker = customers.lookup('picker', (_, lookup) => {
      return lookup
        .setFields(customers.pick('id', 'name'))
        .setRoles({ name: 'input' })
        .withData([{ id: '1', name: 'Acaia' }])
    })

    const response = await picker.resolve(lookupContext(picker, ''))

    assert.deepEqual(response.kind === 'success' ? response.node.roles : undefined, {
      name: 'input',
    })
  })

  test('return the error response the resolver returned', async ({ assert }) => {
    const customers = customersResource()
    const picker = customers.lookup('picker', (ctx) => ctx.error(503, 'E_SEARCH_UNAVAILABLE'))

    assert.deepEqual(await picker.resolve(lookupContext(picker, 'coffee')), {
      kind: 'error',
      status: 503,
      code: 'E_SEARCH_UNAVAILABLE',
    })
  })
})

test.group('lookupVia', () => {
  test('ride the ref node as its input variant, names only', ({ assert }) => {
    const { customers, picker } = customersWithPicker()

    const customer = fields.ref('customer', () => customers, {
      display: 'name',
      inputVariant: lookupVia(picker, { display: ['name'], pick: 'id' }),
    })

    assert.deepEqual(customer[TO_NODE](EMIT_CONTEXT), {
      kind: 'ref',
      name: 'customer',
      label: '',
      display: { kind: 'text', name: 'name', label: '' },
      inputVariant: {
        kind: 'lookup',
        resource: 'customers',
        name: 'picker',
        display: ['name'],
        pick: 'id',
      },
    })
  })

  test('carry the fill map onto the wire', ({ assert }) => {
    const { picker } = customersWithPicker()

    const postCode = fields.text('postCode', {
      inputVariant: lookupVia(picker, {
        display: ['name'],
        pick: 'id',
        fill: { name: 'city' },
      }),
    })

    assert.deepEqual(postCode[TO_NODE](), {
      kind: 'text',
      name: 'postCode',
      label: '',
      inputVariant: {
        kind: 'lookup',
        resource: 'customers',
        name: 'picker',
        display: ['name'],
        pick: 'id',
        fill: { name: 'city' },
      },
    })
  })

  test('read a thunked source at emit, for the import-cycle case', ({ assert }) => {
    const { customers, picker } = customersWithPicker()

    const customer = fields.ref('customer', () => customers, {
      display: 'name',
      inputVariant: lookupVia(() => picker, { display: ['name'], pick: 'id' }),
    })

    assert.deepEqual(customer[TO_NODE](EMIT_CONTEXT).inputVariant, {
      kind: 'lookup',
      resource: 'customers',
      name: 'picker',
      display: ['name'],
      pick: 'id',
    })
  })

  test('one picked name passes that field value through', ({ expectTypeOf }) => {
    const { picker } = customersWithPicker()

    expectTypeOf(lookupVia(picker, { display: ['name'], pick: 'id' })).toEqualTypeOf<
      LookupTarget<string>
    >()
  })

  test('a pick is one name — a list cannot be spelled', () => {
    const { picker } = customersWithPicker()

    // @ts-expect-error a pick names one field; several values is what fill is for
    lookupVia(picker, { display: ['name'], pick: ['id', 'name'] })
  })

  test('reject names the lookup does not declare', () => {
    const { picker } = customersWithPicker()

    // @ts-expect-error 'email' is not among the lookup's declared fields
    lookupVia(picker, { display: ['email'], pick: 'id' })
    // @ts-expect-error 'email' is not among the lookup's declared fields
    lookupVia(picker, { display: ['name'], pick: 'email' })
    // @ts-expect-error 'rating' was not declared by this lookup's resolver
    lookupVia(picker, { display: ['name'], pick: 'id', fill: { rating: 'score' } })
  })

  test('a text input only takes a lookup whose pick writes a string', () => {
    const customers = customersResource()
    const picker = customers.lookup('picker', (_, lookup) => {
      return lookup.setFields(customers.pick('id', 'rating')).withData([])
    })

    fields.text('postCode', {
      inputVariant: lookupVia(picker, { display: ['id'], pick: 'id' }),
    })

    fields.text('postCode', {
      // @ts-expect-error picking 'rating' writes a number, and a text input holds a string
      inputVariant: lookupVia(picker, { display: ['id'], pick: 'rating' }),
    })
  })

  test('cardinality many wraps what the pick writes', ({ expectTypeOf }) => {
    const { customers, picker } = customersWithPicker()

    const tags = fields.ref('customer', () => customers, {
      display: 'name',
      inputVariant: lookupVia(picker, { display: ['name'], pick: 'id' }),
      cardinality: 'many',
    })

    expectTypeOf(tags).toEqualTypeOf<RefFieldBuilder<'customer', string, 'many'>>()
  })
})

test.group('Form | the value binding', () => {
  test('a pick whose value matches the input compiles', ({ expectTypeOf }) => {
    const { customers, picker } = customersWithPicker()
    const orders = defineResource('orders', [
      fields.ref('customer', () => customers, {
      display: 'name',
        inputVariant: lookupVia(picker, { display: ['name'], pick: 'id' }),
      }),
      fields.number('total'),
    ])

    const schema = stubSchema<{ customer: string; total: number }>()
    const place = orders.action('place', schema, () => {})
    const formBuilder = form(place)

    expectTypeOf(
      formBuilder.fields(...orders.pick('customer', 'total'))
    ).toExtend<FormFieldsBuilder>()
  })

  test('a pick whose value the input does not accept is refused', () => {
    const { customers, picker } = customersWithPicker()
    const orders = defineResource('orders', [
      fields.ref('customer', () => customers, {
      display: 'name',
        inputVariant: lookupVia(picker, { display: ['name'], pick: 'id' }),
      }),
    ])

    const schema = stubSchema<{ customer: { id: string; label: string } }>()
    const place = orders.action('place', schema, () => {})
    const formBuilder = form(place)

    // @ts-expect-error the pick writes a string, the action wants an object
    formBuilder.fields(...orders.pick('customer'))
  })

  test('a ref with no lookup declares nothing and passes by name', () => {
    const customers = customersResource()
    const orders = defineResource('orders', [
      fields.ref('customer', () => customers, { display: 'name' }),
    ])

    const schema = stubSchema<{ customer: { anything: string[] } }>()
    const place = orders.action('place', schema, () => {})

    form(place).fields(...orders.pick('customer'))
  })

  test('every declared value is held to the input, lookups or not', () => {
    const orders = defineResource('orders', [fields.text('note')])

    const schema = stubSchema<{ note: number }>()
    const place = orders.action('place', schema, () => {})

    // @ts-expect-error a text field puts a string on the wire, the action wants a number
    form(place).fields(...orders.pick('note'))
  })
})

test.group('Form | initial values of a looked-up ref', () => {
  /**
   * An orders form over the customers picker, ready to open with whatever
   * initial value a spec hands it.
   */
  function orderForm(initial: Record<string, unknown>, cardinality?: 'many') {
    const { customers, picker } = customersWithPicker()
    const customer = fields.ref('customer', () => customers, {
      display: 'name',
      inputVariant: lookupVia(picker, { display: ['name'], pick: 'id' }),
    })

    const orders = defineResource('orders', [
      cardinality === 'many' ? customer.configure({ cardinality: 'many' }) : customer,
    ])
    const place = orders.action('place', stubSchema(), () => {})
    const formBuilder = form(place)

    return formBuilder
      .setContent([formBuilder.fields(...orders.pick('customer'))])
      .withInitialData({ customer: initial['customer'] })
  }

  const ctx = () =>
    new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'create' })

  // The three tests below are the forms-phase boundary: a form reads its
  // initial values through the node walk, and relations no longer convert
  // there — they convert on the field ([[0131]]). The forms phase moves the
  // walk onto the field builders; these come back green with it.
  test('a record initial emits as a selected option', async ({ assert }) => {
    const formBuilder = orderForm({
      customer: { id: 'cus_1', name: 'Acaia', email: 'kept@off.the.wire' },
    })

    const node = await formBuilder[RESOLVE](ctx())
    assert.deepEqual(node.initial, { customer: { value: 'cus_1', label: 'Acaia' } })
  }).skip(true, 'relations convert on the field now; forms move off the node walk next')

  test("a stored scalar passes through as the store's own value", async ({ assert }) => {
    const node = await orderForm({ customer: 'cus_1' })[RESOLVE](ctx())

    assert.deepEqual(node.initial, { customer: 'cus_1' })
  }).skip(true, 'relations convert on the field now; forms move off the node walk next')

  test('cardinality many emits one option per record', async ({ assert }) => {
    const formBuilder = orderForm(
      {
        customer: [
          { id: 'cus_1', name: 'Acaia' },
          { id: 'cus_2', name: 'Bonavita' },
        ],
      },
      'many'
    )

    const node = await formBuilder[RESOLVE](ctx())
    assert.deepEqual(node.initial, {
      customer: [
        { value: 'cus_1', label: 'Acaia' },
        { value: 'cus_2', label: 'Bonavita' },
      ],
    })
  }).skip(true, 'relations convert on the field now; forms move off the node walk next')
})
