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
import { E_DUPLICATE_LOOKUP, E_LOOKUP_ARG_WITHOUT_FIELD } from '../src/errors.ts'
import { RESOLVE, TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { type FormFieldsBuilder } from '../src/builders/form_fields.ts'
import { type RefFieldBuilder } from '../src/builders/fields/ref.ts'
import { lookupVia, type SearchInputVariant } from '../src/builders/search_input_variant.ts'
import { optionsVia, type OptionsInputVariant } from '../src/builders/options_input_variant.ts'
import type { ExtractResourceRecord } from '../src/types.ts'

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
  const picker = customers.lookup('picker').use((_, lookup) => {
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
      () => customers.lookup('picker').use((_, lookup) => lookup),
      E_DUPLICATE_LOOKUP,
      'Duplicate lookup "picker" defined on resource "customers".'
    )
  })
})

test.group('LookupDefinition | use', () => {
  test('refuse a second use, and refuse to resolve with none', async ({ assert }) => {
    const { customers, picker } = customersWithPicker()
    const bare = customers.lookup('bare')

    assert.throws(
      () => picker.use((_, lookup) => lookup.setFields(customers.pick('id')).withData([])),
      'The lookup "picker" on resource "customers" already has a callback. Call use() one time.'
    )
    await assert.rejects(
      () => bare.resolve(lookupContext(bare)),
      'The lookup "bare" on resource "customers" has no callback. Call use() on it.'
    )
  })
})

test.group('LookupDefinition | resolve', () => {
  test('return the complete node with declared fields and remapped records', async ({ assert }) => {
    const customers = customersResource()
    const picker = customers.lookup('picker').use((ctx, lookup) => {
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
    const picker = customers.lookup('picker').use((ctx, lookup) => {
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
    const picker = customers.lookup('picker').use((_, lookup) => {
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
    const picker = customers.lookup('picker').use((ctx) => ctx.error(503, 'E_SEARCH_UNAVAILABLE'))

    assert.deepEqual(await picker.resolve(lookupContext(picker, 'coffee')), {
      kind: 'error',
      status: 503,
      code: 'E_SEARCH_UNAVAILABLE',
    })
  })

  test('declare params and read their values from the args', async ({ assert, expectTypeOf }) => {
    const customers = customersResource()
    const byCountry = customers.lookup('byCountry', { params: ['country'] }).use((ctx, lookup) => {
      expectTypeOf(ctx.paramValues).toEqualTypeOf<{ readonly country: string }>()

      return lookup
        .setFields(customers.pick('id', 'name'))
        .withData([{ id: ctx.paramValues.country, name: ctx.searchQuery }])
    })

    assert.deepEqual(byCountry.params, ['country'])
    expectTypeOf(byCountry.params).toEqualTypeOf<readonly ['country']>()

    assert.deepEqual(await byCountry.resolve(lookupContext(byCountry, 'ada', ['CA'])), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [
          { kind: 'text', name: 'id', label: '' },
          { kind: 'text', name: 'name', label: '' },
        ],
        data: [{ id: 'CA', name: 'ada' }],
      },
    })
  })

  test('a lookup without params declares an empty tuple', ({ assert, expectTypeOf }) => {
    const { picker } = customersWithPicker()

    assert.deepEqual(picker.params, [])
    expectTypeOf(picker.params).toEqualTypeOf<readonly []>()
  })
})

test.group('lookupVia', () => {
  test('ride the ref node as its input variant, names only', ({ assert }) => {
    const { customers, picker } = customersWithPicker()

    const customer = fields.ref('customer', () => customers, {
      display: 'name',
      inputVariant: lookupVia(picker, { value: 'id', label: 'name' }),
    })

    assert.deepEqual(customer[TO_NODE](EMIT_CONTEXT), {
      kind: 'ref',
      name: 'customer',
      label: '',
      display: { kind: 'text', name: 'name', label: '' },
      inputVariant: {
        kind: 'search',
        lookup: { kind: 'lookup', resource: 'customers', name: 'picker' },
        value: 'id',
        label: 'name',
      },
    })
  })

  test('read a thunked source at emit, for the import-cycle case', ({ assert }) => {
    const { customers, picker } = customersWithPicker()

    const customer = fields.ref('customer', () => customers, {
      display: 'name',
      inputVariant: lookupVia(() => picker, { value: 'id', label: 'name' }),
    })

    assert.deepEqual(customer[TO_NODE](EMIT_CONTEXT).inputVariant, {
      kind: 'search',
      lookup: { kind: 'lookup', resource: 'customers', name: 'picker' },
      value: 'id',
      label: 'name',
    })
  })

  test('the value field passes its declared value through', ({ expectTypeOf }) => {
    const { picker } = customersWithPicker()

    expectTypeOf(lookupVia(picker, { value: 'id', label: 'name' })).toEqualTypeOf<
      SearchInputVariant<string>
    >()
  })

  test('the value is one name — a list cannot be spelled', () => {
    const { picker } = customersWithPicker()

    // @ts-expect-error the value names one field
    lookupVia(picker, { value: ['id', 'name'], label: 'name' })
  })

  test('reject names the lookup does not declare', () => {
    const { picker } = customersWithPicker()

    // @ts-expect-error 'email' is not among the lookup's declared fields
    lookupVia(picker, { value: 'email', label: 'name' })
    // @ts-expect-error 'email' is not among the lookup's declared fields
    lookupVia(picker, { value: 'id', label: 'email' })
  })

  test('the label is required', () => {
    const { picker } = customersWithPicker()

    // @ts-expect-error the closed input needs a label field
    lookupVia(picker, { value: 'id' })
  })

  test('a text input takes no lookup', () => {
    const { picker } = customersWithPicker()

    fields.text('postCode', {
      // @ts-expect-error the text kind declares no lookup variant
      inputVariant: lookupVia(picker, { value: 'id', label: 'name' }),
    })
  })

  test('cardinality many wraps what the value writes', ({ expectTypeOf }) => {
    const { customers, picker } = customersWithPicker()

    const tags = fields.ref('customer', () => customers, {
      display: 'name',
      inputVariant: lookupVia(picker, { value: 'id', label: 'name' }),
      cardinality: 'many',
    })

    expectTypeOf(tags).toEqualTypeOf<
      RefFieldBuilder<'customer', string, 'many', ExtractResourceRecord<typeof customers>>
    >()
  })
})

test.group('optionsVia', () => {
  test('ride the enum node as its input variant', ({ assert }) => {
    const { picker } = customersWithPicker()

    const customer = fields.enum('customer', [{ value: 'cus_1', label: 'Acaia' }], {
      inputVariant: optionsVia(picker, { value: 'id', label: 'name' }),
    })

    assert.deepEqual(customer[TO_NODE](EMIT_CONTEXT), {
      kind: 'enum',
      name: 'customer',
      label: '',
      options: [{ value: 'cus_1', label: 'Acaia' }],
      inputVariant: {
        kind: 'options',
        lookup: { kind: 'lookup', resource: 'customers', name: 'picker' },
        value: 'id',
        label: 'name',
      },
    })
  })

  test('ride the ref node as its input variant', ({ assert, expectTypeOf }) => {
    const { customers, picker } = customersWithPicker()

    const variant = optionsVia(picker, { value: 'id', label: 'name' })
    expectTypeOf(variant).toEqualTypeOf<OptionsInputVariant<string>>()

    const customer = fields.ref('customer', () => customers, {
      display: 'name',
      inputVariant: variant,
    })
    expectTypeOf(customer).toEqualTypeOf<
      RefFieldBuilder<'customer', string, 'one', ExtractResourceRecord<typeof customers>>
    >()

    assert.deepEqual(customer[TO_NODE](EMIT_CONTEXT).inputVariant, {
      kind: 'options',
      lookup: { kind: 'lookup', resource: 'customers', name: 'picker' },
      value: 'id',
      label: 'name',
    })
  })

  test('a static enum variant still passes as it is', ({ assert }) => {
    const status = fields.enum('status', [{ value: 'open', label: 'Open' }], {
      inputVariant: 'radio',
    })

    assert.equal(status[TO_NODE](EMIT_CONTEXT).inputVariant, 'radio')
  })
})

test.group('Lookup args', () => {
  /** A states lookup with a country param, and a country field to feed it. */
  function statesWithCountry() {
    const states = defineResource('states', [fields.text('code'), fields.text('name')])
    const byCountry = states
      .lookup('byCountry', { params: ['country'] })
      .use((_, lookup) => lookup.setFields(states.pick('code', 'name')).withData([]))
    const country = fields.text('country')

    return { states, byCountry, country }
  }

  test('emit a field builder arg as a path and a literal as a value', ({ assert }) => {
    const { states, byCountry, country } = statesWithCountry()

    const state = fields.ref('state', () => states, {
      display: 'name',
      inputVariant: optionsVia(byCountry, [country], { value: 'code', label: 'name' }),
    })

    assert.deepEqual(state[TO_NODE](EMIT_CONTEXT).inputVariant, {
      kind: 'options',
      lookup: {
        kind: 'lookup',
        resource: 'states',
        name: 'byCountry',
        args: [{ path: 'country' }],
      },
      value: 'code',
      label: 'name',
    })

    const fixed = fields.ref('state', () => states, {
      display: 'name',
      inputVariant: lookupVia(byCountry, ['US'], { value: 'code', label: 'name' }),
    })

    assert.deepEqual(fixed[TO_NODE](EMIT_CONTEXT).inputVariant, {
      kind: 'search',
      lookup: {
        kind: 'lookup',
        resource: 'states',
        name: 'byCountry',
        args: [{ value: 'US' }],
      },
      value: 'code',
      label: 'name',
    })
  })

  test('the args tuple must match the declared params', () => {
    const { byCountry, country } = statesWithCountry()
    const { picker } = customersWithPicker()

    // @ts-expect-error a lookup with a param takes its arg
    optionsVia(byCountry, { value: 'code', label: 'name' })
    // @ts-expect-error one param, two args
    optionsVia(byCountry, [country, country], { value: 'code', label: 'name' })
    // @ts-expect-error a lookup without params takes no args
    lookupVia(picker, [country], { value: 'id', label: 'name' })
  })

  test('throw at resolve when a path arg names no field on the same record', async ({ assert }) => {
    const { states, byCountry, country } = statesWithCountry()
    const state = fields.ref('state', () => states, {
      display: 'name',
      inputVariant: optionsVia(byCountry, [country], { value: 'code', label: 'name' }),
    })
    const orders = defineResource('orders', [country, state])
    const place = orders
      .action('place', stubSchema<{ country: string; state: string }>())
      .use(() => {})

    const complete = form(place)
    complete.setContent([complete.fields(...orders.pick('country', 'state'))])
    await complete[RESOLVE](
      new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'create' })
    )

    const incomplete = form(place)
    incomplete.setContent([incomplete.fields(...orders.pick('state'))])
    await assert.rejects(
      () =>
        incomplete[RESOLVE](
          new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'create' })
        ),
      E_LOOKUP_ARG_WITHOUT_FIELD
    )
  })
})

test.group('Form | the value binding', () => {
  test('a value whose type matches the input compiles', ({ expectTypeOf }) => {
    const { customers, picker } = customersWithPicker()
    const orders = defineResource('orders', [
      fields.ref('customer', () => customers, {
        display: 'name',
        inputVariant: lookupVia(picker, { value: 'id', label: 'name' }),
      }),
      fields.number('total'),
    ])

    const schema = stubSchema<{ customer: string; total: number }>()
    const place = orders.action('place', schema).use(() => {})
    const formBuilder = form(place)

    expectTypeOf(
      formBuilder.fields(...orders.pick('customer', 'total'))
    ).toExtend<FormFieldsBuilder>()
  })

  test('a value whose type the input does not accept is refused', () => {
    const { customers, picker } = customersWithPicker()
    const orders = defineResource('orders', [
      fields.ref('customer', () => customers, {
        display: 'name',
        inputVariant: lookupVia(picker, { value: 'id', label: 'name' }),
      }),
    ])

    const schema = stubSchema<{ customer: { id: string; label: string } }>()
    const place = orders.action('place', schema).use(() => {})
    const formBuilder = form(place)

    // @ts-expect-error the value field writes a string, the action wants an object
    formBuilder.fields(...orders.pick('customer'))
  })

  test('a ref with no lookup declares nothing and passes by name', () => {
    const customers = customersResource()
    const orders = defineResource('orders', [
      fields.ref('customer', () => customers, { display: 'name' }),
    ])

    const schema = stubSchema<{ customer: { anything: string[] } }>()
    const place = orders.action('place', schema).use(() => {})

    form(place).fields(...orders.pick('customer'))
  })

  test('every declared value is held to the input, lookups or not', () => {
    const orders = defineResource('orders', [fields.text('note')])

    const schema = stubSchema<{ note: number }>()
    const place = orders.action('place', schema).use(() => {})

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
      inputVariant: lookupVia(picker, { value: 'id', label: 'name' }),
    })

    const orders = defineResource('orders', [
      cardinality === 'many' ? customer.configure({ cardinality: 'many' }) : customer,
    ])
    const place = orders.action('place', stubSchema()).use(() => {})
    const formBuilder = form(place)

    return formBuilder
      .setContent([formBuilder.fields(...orders.pick('customer'))])
      .withInitialData({ customer: initial['customer'] })
  }

  const ctx = () =>
    new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'create' })

  test('a record initial emits as a selected option', async ({ assert }) => {
    const formBuilder = orderForm({
      customer: { id: 'cus_1', name: 'Acaia', email: 'kept@off.the.wire' },
    })

    const node = await formBuilder[RESOLVE](ctx())
    assert.deepEqual(node.initial, { customer: { value: 'cus_1', label: 'Acaia' } })
  })

  test("a stored scalar passes through as the store's own value", async ({ assert }) => {
    const node = await orderForm({ customer: 'cus_1' })[RESOLVE](ctx())

    assert.deepEqual(node.initial, { customer: 'cus_1' })
  })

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
  })
})
