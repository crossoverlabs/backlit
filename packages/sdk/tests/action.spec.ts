/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { actionContext, stubSchema } from './helpers.ts'
import { defineResource } from '../src/resource.ts'
import { RequestContext } from '../src/request_context.ts'
import { fields } from '../src/builders/fields/main.ts'

test.group('Actions | registration', () => {
  test('refuse a second use, and refuse to execute with none', async ({ assert }) => {
    const orders = defineResource('orders', [fields.text('taxId')])
    const schema = stubSchema<{ taxId: string }>()
    const bare = orders.action('bare', schema)
    const place = orders.action('place', schema).use(() => {})

    assert.throws(
      () => place.use(() => {}),
      'The action "place" on resource "orders" already has a callback. Call use() one time.'
    )
    await assert.rejects(
      () => bare.execute(actionContext(bare, { taxId: 'ABCDE1234F' })),
      'The action "bare" on resource "orders" has no callback. Call use() on it.'
    )
  })

  test('register an action under its name, addressed with its resource', ({ assert }) => {
    const orders = defineResource('orders', [fields.text('taxId')])
    const schema = stubSchema<{ taxId: string }>()

    const place = orders.action('place', schema).use(() => {})

    assert.equal(place.resource, 'orders')
    assert.equal(place.name, 'place')
    assert.deepEqual(place.getAddress(), {
      resource: 'orders',
      action: 'place',
      args: [],
      key: 'orders/place',
    })
    assert.strictEqual(place.schema, schema)
  })

  test('refuse two actions under one name', ({ assert }) => {
    const orders = defineResource('orders', [])
    orders.action('place', stubSchema()).use(() => {})

    assert.throws(
      () => orders.action('place', stubSchema()).use(() => {}),
      'Duplicate action "place" defined on resource "orders".'
    )
  })

  test('return a registered action by name, and undefined for an unknown one', ({ assert }) => {
    const orders = defineResource('orders', [])
    const place = orders.action('place', stubSchema()).use(() => {})

    assert.strictEqual(orders.getAction('place'), place)
    assert.isUndefined(orders.getAction('cancel'))
  })
})

test.group('Actions | execution', () => {
  test('run the handler with validated data in the action context', async ({ assert }) => {
    const orders = defineResource('orders', [])
    const seen: unknown[] = []

    const place = orders.action('place', stubSchema<{ taxId: string }>()).use((ctx) => {
      seen.push(ctx)
      return ctx.notify('Placed.')
    })

    const result = await place.execute(actionContext(place, { taxId: 'ABCDE1234F' }))

    assert.deepEqual(result, {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'Placed.' }],
    })
    assert.instanceOf(seen[0], RequestContext)

    const ctx = seen[0] as RequestContext<'action', readonly [], { taxId: string }>
    assert.equal(ctx.kind, 'action')
    assert.equal(ctx.resource, 'orders')
    assert.equal(ctx.name, 'place')
    assert.deepEqual(ctx.data, { taxId: 'ABCDE1234F' })
  })

  test('hand the handler what the schema made of the payload, not the raw input', async ({
    assert,
  }) => {
    const orders = defineResource('orders', [])
    let seen: unknown
    const place = orders
      .action(
        'place',
        stubSchema<{ taxId: string }>((value) => ({
          value: { taxId: String((value as { taxId: unknown }).taxId).toUpperCase() },
        }))
      )
      .use((ctx) => {
        seen = ctx.data
      })

    await place.execute(actionContext(place, { taxId: 'abcde1234f' }))
    assert.deepEqual(seen, { taxId: 'ABCDE1234F' })
  })

  test('throw on a payload the schema refuses, carrying the issues on cause', async ({
    assert,
  }) => {
    const orders = defineResource('orders', [])
    const place = orders
      .action(
        'place',
        stubSchema<{ taxId: string }>(() => ({
          issues: [{ message: 'taxId is required', path: ['taxId'] }],
        }))
      )
      .use(() => {
        throw new Error('never reached')
      })

    try {
      await place.execute(actionContext(place, {}))
      assert.fail('expected execute to throw')
    } catch (error) {
      assert.equal((error as Error).message, 'Validation failed for action "orders/place".')
      assert.deepEqual((error as Error).cause, [{ message: 'taxId is required', path: ['taxId'] }])
    }
  })

  test('report a run that succeeded, carrying nothing back with it', async ({ assert }) => {
    const orders = defineResource('orders', [])
    const place = orders.action('place', stubSchema<{ taxId: string }>()).use(() => {})

    assert.deepEqual(await place.attempt(actionContext(place, { taxId: 'ABCDE1234F' })), {
      kind: 'success',
      status: 200,
    })
  })

  test('carry what a handler said and where it sent the person, together', async ({ assert }) => {
    const customers = defineResource('customers', [])
    const detail = customers.view('detail', ['id']).use(() => [])
    const create = customers
      .action('create', stubSchema<{ name: string }>())
      .use((ctx) => ctx.redirectTo(detail, [42]).notify('Customer created.'))

    assert.deepEqual(await create.attempt(actionContext(create, { name: 'Ada' })), {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'customers', view: 'detail', args: ['42'] },
      notifications: [{ text: 'Customer created.' }],
    })
  })

  test('check a redirect against the target view params', ({ assert }) => {
    const orders = defineResource('orders', [])
    const list = orders.view('list').use(() => [])
    const detail = orders.view('detail', ['account', 'id']).use(() => [])
    const ctx = actionContext({ resource: 'orders', name: 'create', params: [] }, {})

    ctx.redirectTo(list)
    ctx.redirectTo(detail, ['acme', 42])
    ctx.redirectTo({ resource: 'orders', view: 'detail' }, ['acme', 42])

    const invalidRedirects = () => {
      // @ts-expect-error a parameterless view does not take arguments
      ctx.redirectTo(list, [42])
      // @ts-expect-error every declared parameter needs one argument
      ctx.redirectTo(detail, [42])
      // @ts-expect-error extra arguments do not match declared parameters
      ctx.redirectTo(detail, ['acme', 42, 'extra'])
      // @ts-expect-error redirect arguments must be strings or numbers
      ctx.redirectTo(detail, ['acme', true])
      // @ts-expect-error an unchecked target must be one object
      ctx.redirectTo('orders', 'detail', ['acme', 42])
    }

    assert.isFunction(invalidRedirects)
  })

  test('name the zone a refresh asked for, and none for the whole page', async ({ assert }) => {
    const orders = defineResource('orders', [])
    const basket = orders.zone('basket', ['id']).use(() => [])
    const recalculate = orders
      .action('recalculate', stubSchema<{ id: string }>())
      .use((ctx) =>
        ctx.refreshZone(basket, [ctx.data.id]).notify({ text: 'Recalculated.', tone: 'success' })
      )
    const archive = orders
      .action('archive', stubSchema<{ id: string }>())
      .use((ctx) => ctx.refresh())
    const ctx = actionContext({ resource: 'orders', name: 'refresh', params: [] }, {})

    const invalidRefreshes = () => {
      // @ts-expect-error refresh does not accept zone names
      ctx.refresh('basket')
      // @ts-expect-error a zone with params needs its args
      ctx.refreshZone(basket)
      // @ts-expect-error extra arguments do not match declared parameters
      ctx.refreshZone(basket, ['1', '2'])
    }

    assert.isFunction(invalidRefreshes)

    assert.deepEqual(await recalculate.attempt(actionContext(recalculate, { id: '1' })), {
      kind: 'refresh',
      status: 200,
      zones: ['orders_basket_1'],
      notifications: [{ text: 'Recalculated.', tone: 'success' }],
    })

    assert.deepEqual(await archive.attempt(actionContext(archive, { id: '1' })), {
      kind: 'refresh',
      status: 200,
    })
  })

  test('say something without touching the screen, and keep every notification in order', async ({
    assert,
  }) => {
    const drafts = defineResource('drafts', [])
    const save = drafts
      .action('save', stubSchema<{ body: string }>())
      .use((ctx) =>
        ctx.notify('Draft saved.').notify({ text: 'Two lines were trimmed.', tone: 'warning' })
      )

    assert.deepEqual(await save.attempt(actionContext(save, { body: 'x' })), {
      kind: 'success',
      status: 200,
      notifications: [
        { text: 'Draft saved.' },
        { text: 'Two lines were trimmed.', tone: 'warning' },
      ],
    })
  })

  test('report the schema failing, with each path as the key its value travelled under', async ({
    assert,
  }) => {
    const orders = defineResource('orders', [])
    const place = orders
      .action(
        'place',
        stubSchema<{ taxId: string }>(() => ({
          issues: [
            { message: 'taxId is required', path: ['taxId'] },
            { message: 'Quantity is too low', path: ['lines', 0, 'qty'] },
            {
              message: 'Postcode is not in the region',
              path: [{ key: 'shipTo' }, { key: 'postcode' }],
            },
            { message: 'Delivery must follow the order date' },
          ],
        }))
      )
      .use(() => {
        throw new Error('never reached')
      })

    assert.deepEqual(await place.attempt(actionContext(place, {})), {
      kind: 'error',
      status: 422,
      code: 'E_ACTION_VALIDATION_FAILED',
      errors: [
        { path: 'taxId', message: 'taxId is required' },
        { path: 'lines.0.qty', message: 'Quantity is too low' },
        { path: 'shipTo.postcode', message: 'Postcode is not in the region' },
        { message: 'Delivery must follow the order date' },
      ],
    })
  })

  test('report the handler refusing named keys, in the shape the schema refuses in', async ({
    assert,
  }) => {
    const customers = defineResource('customers', [])
    const create = customers
      .action('create', stubSchema<{ email: string }>())
      .use((ctx) => ctx.fail({ email: 'A customer with this email already exists.' }))

    assert.deepEqual(await create.attempt(actionContext(create, { email: 'ada@example.com' })), {
      kind: 'error',
      status: 422,
      code: 'E_ACTION_FAILED',
      errors: [{ path: 'email', message: 'A customer with this email already exists.' }],
    })
  })

  test('report a handler failing the payload itself, under the code it named', async ({
    assert,
  }) => {
    const orders = defineResource('orders', [])
    const place = orders
      .action('place', stubSchema<{ card: string }>())
      .use((ctx) => ctx.fail('Payment was declined by the issuer.', { code: 'E_PAYMENT_DECLINED' }))

    assert.deepEqual(await place.attempt(actionContext(place, { card: '4242' })), {
      kind: 'error',
      status: 422,
      code: 'E_PAYMENT_DECLINED',
      errors: [{ message: 'Payment was declined by the issuer.' }],
    })
  })

  test('let an unexpected throw stay an exception rather than become a failure', async ({
    assert,
  }) => {
    const orders = defineResource('orders', [])
    const place = orders.action('place', stubSchema<{ taxId: string }>()).use(() => {
      throw new Error('the database is on fire')
    })

    await assert.rejects(
      () => place.attempt(actionContext(place, { taxId: 'ABCDE1234F' })),
      'the database is on fire'
    )
  })

  test('hand an action the args it was addressed with, and never the payload', async ({
    assert,
  }) => {
    const customers = defineResource('customers', [])
    const seen: unknown[] = []

    const update = customers.action('update', ['id'], stubSchema<{ name: string }>()).use((ctx) => {
      seen.push(ctx.data, ctx.paramValues.id, ctx.args)
      return ctx.notify('Saved.')
    })

    assert.deepEqual(update.params, ['id'])
    assert.deepEqual(await update.attempt(actionContext(update, { name: 'Ada' }, ['42'])), {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'Saved.' }],
    })
    assert.deepEqual(seen[0], { name: 'Ada' })
    assert.equal(seen[1], '42')
    assert.deepEqual(seen[2], ['42'])
  })

  test('refuse an action invoked without its params, before the schema runs', async ({
    assert,
  }) => {
    const customers = defineResource('customers', [])
    const validated: unknown[] = []

    const update = customers
      .action(
        'update',
        ['id'],
        stubSchema<{ name: string }>((value) => {
          validated.push(value)
          return { value: value as { name: string } }
        })
      )
      .use(() => {
        throw new Error('never reached')
      })

    await assert.rejects(
      () => update.attempt(actionContext(update, { name: 'Ada' })),
      '"customers/update" declares params and was invoked without them.'
    )

    // The address was judged before the payload was: an invocation that named
    // no values is not a payload that failed validation.
    assert.deepEqual(validated, [])
  })

  test('build a complete address only when every declared value is given', ({ assert }) => {
    const customers = defineResource('customers', [])
    const update = customers.action('update', ['id'], stubSchema<{ name: string }>()).use(() => {})

    assert.deepEqual(update.getAddress([42]), {
      resource: 'customers',
      action: 'update',
      args: ['42'],
      key: 'customers/update/42',
    })
    assert.throws(
      () => update.getAddress(),
      '"customers/update" declares params and was invoked without them.'
    )
  })

  test('return issues from validate without throwing', async ({ assert }) => {
    const orders = defineResource('orders', [])
    const place = orders
      .action(
        'place',
        stubSchema<{ taxId: string }>(() => ({ issues: [{ message: 'nope' }] }))
      )
      .use(() => {})

    const result = await place.validate({})
    assert.deepEqual(result.issues, [{ message: 'nope' }])
  })
})
