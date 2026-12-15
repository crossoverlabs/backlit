/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type {
  ErrorResponse,
  RedirectResponse,
  RefreshResponse,
  SuccessResponse,
} from '@usebacklit/protocol'
import * as z from 'zod'

import {
  defineResource,
  type ActionDefinition,
  type Context,
  type Handler,
  type Middleware,
  type Resource,
  type ViewDefinition,
  type ZoneDefinition,
} from '../../src/main.ts'
import { note } from '../helpers/resources.ts'

test.group('Types | resources', () => {
  test('give a resource typed by its name', ({ expectTypeOf }) => {
    expectTypeOf(defineResource('invoices')).toEqualTypeOf<Resource<'invoices'>>()
    expectTypeOf(defineResource('invoices').name).toEqualTypeOf<'invoices'>()
  })

  test('give each definition typed by the names of its params', ({ expectTypeOf }) => {
    const invoices = defineResource('invoices')

    expectTypeOf(invoices.view('show', ['id'])).toEqualTypeOf<ViewDefinition<readonly ['id']>>()
    expectTypeOf(invoices.view('index')).toEqualTypeOf<ViewDefinition<[]>>()
    expectTypeOf(invoices.zone('payments', ['id'])).toEqualTypeOf<ZoneDefinition<readonly ['id']>>()
    expectTypeOf(invoices.action('archive', ['id'])).toEqualTypeOf<
      ActionDefinition<readonly ['id'], unknown>
    >()
  })

  test('give each definition as a plain handler typed by the names of its params', ({
    expectTypeOf,
  }) => {
    const invoices = defineResource('invoices')

    expectTypeOf(invoices.view('show', ['id']).toJSON()).toEqualTypeOf<Handler<readonly ['id']>>()
    expectTypeOf(invoices.zone('payments').toJSON()).toEqualTypeOf<Handler<[]>>()
    expectTypeOf(invoices.action('approve').toJSON()).toEqualTypeOf<Handler<[]>>()
    expectTypeOf(invoices.findView('show')).toEqualTypeOf<Handler | null>()
    expectTypeOf(invoices.findViewOrFail('show')).toEqualTypeOf<Handler>()
    expectTypeOf(invoices.findZoneOrFail('payments')).toEqualTypeOf<Handler>()
    expectTypeOf(invoices.findActionOrFail('approve')).toEqualTypeOf<Handler>()
  })

  test('give the default ID of a zone for one string arg for each param', ({ expectTypeOf }) => {
    const payments = defineResource('invoices').zone('payments', ['id'])

    expectTypeOf(payments.defaultIdFor(['7'])).toEqualTypeOf<string>()
    // @ts-expect-error -- the zone takes one arg
    payments.defaultIdFor([])
    // @ts-expect-error -- the zone takes one arg
    payments.defaultIdFor(['7', '8'])
    // @ts-expect-error -- each arg is a string
    payments.defaultIdFor([7])
  })

  test('refuse params that are not a list of names', () => {
    const invoices = defineResource('invoices')
    // @ts-expect-error -- params is a list of names
    invoices.view('show', 'id')
    // @ts-expect-error -- each param is a name
    invoices.zone('payments', [1])
  })
})

test.group('Types | ctx.params', () => {
  test('give each declared param as a string by its name', ({ expectTypeOf }) => {
    defineResource('invoices')
      .view('line', ['invoiceId', 'lineId'])
      .use((ctx) => {
        expectTypeOf(ctx.params).toEqualTypeOf<{
          readonly invoiceId: string
          readonly lineId: string
        }>()
        expectTypeOf(ctx.params.invoiceId).toEqualTypeOf<string>()
        expectTypeOf(ctx.args).toEqualTypeOf<[string, string]>()
        return note(ctx.params.lineId)
      })
  })

  test('refuse a param that the definition does not declare', () => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => {
      // @ts-expect-error -- the view declares only `id`
      return note(ctx.params.slug)
    })
    invoices.zone('totals').use((ctx) => {
      // @ts-expect-error -- the zone declares no param
      return note(ctx.params.id)
    })
    invoices.action('approve', ['id']).use((ctx) => {
      // @ts-expect-error -- the action declares only `id`
      void ctx.params.invoiceId
      return undefined
    })
  })

  test('keep the other members of the context in the handler', ({ expectTypeOf }) => {
    defineResource('invoices')
      .view('show', ['id'])
      .use((ctx) => {
        expectTypeOf(ctx.resource).toEqualTypeOf<string>()
        expectTypeOf(ctx.http).toEqualTypeOf<Context['http']>()
        expectTypeOf(ctx.user).toEqualTypeOf<Context['user']>()
        return note(ctx.params.id)
      })
  })
})

test.group('Types | handlers', () => {
  test('accept one node, a list of nodes or a Backlit response from a view and a zone', () => {
    const invoices = defineResource('invoices')
    invoices.view('one').use(() => note('One'))
    invoices.view('many').use(async () => [note('One'), note('Two')])
    invoices.view('missing').use((ctx) => ctx.notFound())
    invoices.zone('totals').use(async () => note('Total'))
  })

  test('refuse a value that is neither content nor a Backlit response from a view', () => {
    const invoices = defineResource('invoices')
    // @ts-expect-error -- a view gives content or a Backlit response
    invoices.view('index').use(() => 'Invoices')
    // @ts-expect-error -- a zone gives content or a Backlit response
    invoices.zone('totals').use(() => 42)
  })

  test('accept a Backlit response or nothing from an action, and refuse content', () => {
    const invoices = defineResource('invoices')
    invoices.action('archive').use(async () => undefined)
    invoices.action('approve').use((ctx) => ctx.refresh())
    // @ts-expect-error -- an action gives a Backlit response, not content
    invoices.action('preview').use(() => note('Preview'))
  })

  test('give an action the output of its schema as the input', ({ expectTypeOf }) => {
    defineResource('invoices')
      .action('approve', ['id'], z.object({ note: z.string(), amount: z.coerce.number() }))
      .use((_ctx, input) => {
        expectTypeOf(input).toEqualTypeOf<{ note: string; amount: number }>()
        return undefined
      })
  })

  test('give an action with no schema an unknown input', ({ expectTypeOf }) => {
    defineResource('invoices')
      .action('archive', ['id'])
      .use((_ctx, input) => {
        expectTypeOf(input).toEqualTypeOf<unknown>()
        return undefined
      })
  })

  test('refuse a schema that is not a Standard Schema', () => {
    // @ts-expect-error -- the schema of an action is a Standard Schema
    defineResource('invoices').action('approve', ['id'], { note: 'string' })
  })

  test('let two definitions of one module refer to each other with no annotation', ({
    expectTypeOf,
  }) => {
    const invoices = defineResource('invoices')
    const index = invoices.view('index').use((ctx) => ctx.redirect(show, ['1']))
    const show = invoices.view('show', ['id']).use((ctx) => ctx.redirect(index))
    const approve = invoices
      .action('approve', ['id'])
      .use((ctx) => ctx.refreshZone(payments, [ctx.params.id]))
    const payments = invoices.zone('payments', ['id']).use((ctx) => ctx.redirect(show, ['1']))

    expectTypeOf(index).toEqualTypeOf<ViewDefinition<[]>>()
    expectTypeOf(show).toEqualTypeOf<ViewDefinition<readonly ['id']>>()
    expectTypeOf(approve).toEqualTypeOf<ActionDefinition<readonly ['id'], unknown>>()
    expectTypeOf(payments).toEqualTypeOf<ZoneDefinition<readonly ['id']>>()
  })
})

test.group('Types | ctx helpers', () => {
  test('give the type of the response of each helper', ({ expectTypeOf }) => {
    const invoices = defineResource('invoices')
    const show = invoices.view('show', ['id'])
    const totals = invoices.zone('totals')
    const readContext = (ctx: Context) => {
      expectTypeOf(ctx.success()).toEqualTypeOf<SuccessResponse>()
      expectTypeOf(ctx.success([note('Paid')])).toEqualTypeOf<SuccessResponse>()
      expectTypeOf(ctx.redirect(show, ['7'])).toEqualTypeOf<RedirectResponse>()
      expectTypeOf(ctx.redirect({ url: 'https://example.com' })).toEqualTypeOf<RedirectResponse>()
      expectTypeOf(ctx.notFound()).toEqualTypeOf<ErrorResponse>()
      expectTypeOf(ctx.fail('Locked', 423)).toEqualTypeOf<ErrorResponse>()
      expectTypeOf(ctx.refresh()).toEqualTypeOf<RefreshResponse>()
      expectTypeOf(ctx.refreshZone(totals)).toEqualTypeOf<RefreshResponse>()
    }
    void readContext
  })

  test('refuse a count of args that differs from the params of the view', () => {
    const invoices = defineResource('invoices')
    const index = invoices.view('index')
    const line = invoices.view('line', ['invoiceId', 'lineId'])
    const readContext = (ctx: Context) => {
      ctx.redirect(index)
      ctx.redirect(index, [])
      ctx.redirect(line, ['7', '1'])
      // @ts-expect-error -- the view takes two args
      ctx.redirect(line, ['7'])
      // @ts-expect-error -- the view takes two args
      ctx.redirect(line)
      // @ts-expect-error -- the view takes no args
      ctx.redirect(index, ['7'])
      // @ts-expect-error -- each arg is a string
      ctx.redirect(line, [7, 1])
    }
    void readContext
  })

  test('refuse a count of args that differs from the params of the zone', () => {
    const invoices = defineResource('invoices')
    const payments = invoices.zone('payments', ['id'])
    const readContext = (ctx: Context) => {
      ctx.refreshZone(payments, ['7'])
      // @ts-expect-error -- the zone takes one arg
      ctx.refreshZone(payments)
      // @ts-expect-error -- the zone takes one arg
      ctx.refreshZone(payments, ['7', '8'])
    }
    void readContext
  })

  test('refuse a redirect to a zone, an action or an object with no url', () => {
    const invoices = defineResource('invoices')
    const payments = invoices.zone('payments')
    const approve = invoices.action('approve')
    const readContext = (ctx: Context) => {
      // @ts-expect-error -- a redirect goes to a view
      ctx.redirect(payments)
      // @ts-expect-error -- a redirect goes to a view
      ctx.redirect(approve)
      // @ts-expect-error -- a redirect to a URL gives `url`
      ctx.redirect({ href: 'https://example.com' })
    }
    void readContext
  })

  test('refuse content that is not a node, and a status that is not a number', () => {
    const readContext = (ctx: Context) => {
      // @ts-expect-error -- the content is a node or a list of nodes
      ctx.success('Paid')
      // @ts-expect-error -- the status is a number
      ctx.fail('Locked', '423')
    }
    void readContext
  })

  test('give the helpers to a middleware', () => {
    const closed: Middleware = async (ctx, next) =>
      ctx.user === undefined ? ctx.fail('Sign in', 401) : next()
    void closed
  })
})
