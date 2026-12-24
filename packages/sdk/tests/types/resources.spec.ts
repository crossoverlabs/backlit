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
  ActionResponse,
  ActionSuccessResponse,
  Block,
  EmbedNode,
  RedirectResponse,
  RefreshResponse,
  Slot,
  ViewResponse,
  ZoneNode,
  ZoneSuccessResponse,
} from '@usebacklit/protocol'
import * as z from 'zod'

import {
  blocks,
  defineResource,
  type ActionContext,
  type ActionDefinition,
  type BlockBuilderContract,
  type ContentResult,
  type Context,
  type Middleware,
  type Resource,
  type ViewContext,
  type ViewDefinition,
  type ZoneContext,
  type ZoneDefinition,
} from '../../src/main.ts'

test.group('Types | resources', () => {
  test('preserve the resource name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(defineResource('invoices')).toEqualTypeOf<Resource<'invoices'>>()
    expectTypeOf(defineResource('invoices').name).toEqualTypeOf<'invoices'>()
  })

  test('infer parameter names for views, zones and actions', ({ expectTypeOf }) => {
    const invoices = defineResource('invoices')

    expectTypeOf(invoices.view('show', ['id'])).toEqualTypeOf<ViewDefinition<readonly ['id']>>()
    expectTypeOf(invoices.view('index')).toEqualTypeOf<ViewDefinition<[]>>()
    expectTypeOf(invoices.zone('payments', ['id'])).toEqualTypeOf<ZoneDefinition<readonly ['id']>>()
    expectTypeOf(invoices.action('archive', ['id'])).toEqualTypeOf<
      ActionDefinition<readonly ['id'], unknown>
    >()
  })

  test('return concrete definition instances from Resource lookup methods', ({ expectTypeOf }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use(() => blocks.callout('Invoice'))
    invoices.zone('payments').use(() => blocks.callout('Payments'))
    invoices.action('approve').use(() => undefined)

    expectTypeOf(invoices.findView('show')).toEqualTypeOf<ViewDefinition | null>()
    expectTypeOf(invoices.findZone('payments')).toEqualTypeOf<ZoneDefinition | null>()
    expectTypeOf(invoices.findAction('approve')).toEqualTypeOf<ActionDefinition | null>()
  })

  test('omit defaultIdFor from ZoneDefinition', ({ expectTypeOf }) => {
    const payments = defineResource('invoices')
      .zone('payments', ['id'])
      .use(() => blocks.callout('Payments'))

    expectTypeOf(payments).not.toHaveProperty('defaultIdFor')
  })

  test('narrow ctx.embedData via ZoneDefinition.embedData<Data>()', ({ expectTypeOf }) => {
    type Invoice = { total: number }
    const invoices = defineResource('invoices')

    invoices.zone('plain').use((ctx) => {
      expectTypeOf(ctx.embedData).toEqualTypeOf<undefined>()
      return blocks.callout('Plain')
    })

    const typed = invoices
      .zone('payments', ['id'])
      .embedData<Invoice>()
      .use((ctx) => {
        expectTypeOf(ctx.embedData).toEqualTypeOf<Invoice | undefined>()
        return blocks.callout(ctx.params.id)
      })

    expectTypeOf(typed).toEqualTypeOf<ZoneDefinition<readonly ['id'], Invoice>>()

    const publicTyped = invoices
      .zone('rates')
      .embedData<Invoice | undefined>()
      .public()
      .use((ctx) => {
        expectTypeOf(ctx.embedData).toEqualTypeOf<Invoice | undefined>()
        return blocks.callout('Rates')
      })

    expectTypeOf(publicTyped).toEqualTypeOf<ZoneDefinition<[], Invoice | undefined>>()
  })

  test('type ZoneDefinition.execute as returning ZoneSuccessResponse and omit render', ({
    expectTypeOf,
  }) => {
    type Invoice = { total: number }
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use(() => blocks.callout('Totals'))
    const payments = invoices
      .zone('payments', ['id'])
      .embedData<Invoice>()
      .use((ctx) => blocks.callout(ctx.params.id))

    expectTypeOf(totals).not.toHaveProperty('render')
    expectTypeOf(payments.execute).toEqualTypeOf<
      (ctx: ZoneContext<readonly ['id'], Invoice>) => Promise<ZoneSuccessResponse>
    >()

    const checkExecution = async (
      paymentsCtx: ZoneContext<readonly ['id'], Invoice>,
      totalsCtx: ZoneContext<[], undefined>
    ) => {
      const response = await payments.execute(paymentsCtx)
      expectTypeOf(response.content).toEqualTypeOf<[ZoneNode]>()
      /** @ts-expect-error -- execute requires matching params and embedData on ctx */
      await payments.execute(totalsCtx)
    }
    void checkExecution
  })

  test('type ViewDefinition.execute and ActionDefinition.execute with per-kind responses', ({
    expectTypeOf,
  }) => {
    const invoices = defineResource('invoices')
    const show = invoices.view('show', ['id']).use((ctx) => blocks.callout(ctx.params.id))
    const approve = invoices.action('approve', ['id']).use(() => undefined)

    expectTypeOf(show.execute).toEqualTypeOf<
      (ctx: ViewContext<readonly ['id']>) => Promise<ViewResponse>
    >()
    expectTypeOf(approve.execute).toEqualTypeOf<
      (ctx: ActionContext<readonly ['id']>, rawInput: unknown) => Promise<ActionResponse>
    >()
  })

  test('require a list of parameter names', () => {
    const invoices = defineResource('invoices')
    void (() => {
      // @ts-expect-error -- params is a list of names
      invoices.view('show', 'id')
      // @ts-expect-error -- each param is a name
      invoices.zone('payments', [1])
    })
  })
})

test.group('Types | ctx.params', () => {
  test('expose each declared parameter as a string on ctx.params', ({ expectTypeOf }) => {
    defineResource('invoices')
      .view('line', ['invoiceId', 'lineId'])
      .use((ctx) => {
        expectTypeOf(ctx.params).toEqualTypeOf<{
          readonly invoiceId: string
          readonly lineId: string
        }>()
        expectTypeOf(ctx.params.invoiceId).toEqualTypeOf<string>()
        expectTypeOf(ctx.args).toEqualTypeOf<[string, string]>()
        return blocks.callout(ctx.params.lineId)
      })
  })

  test('reject undeclared parameter names', () => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => {
      // @ts-expect-error -- the view declares only `id`
      return blocks.callout(ctx.params.slug)
    })
    invoices.zone('totals').use((ctx) => {
      // @ts-expect-error -- the zone declares no param
      return blocks.callout(ctx.params.id)
    })
    invoices.action('approve', ['id']).use((ctx) => {
      // @ts-expect-error -- the action declares only `id`
      void ctx.params.invoiceId
      return undefined
    })
  })

  test('preserve the rest of Context in the handler and scope per-kind members', ({
    expectTypeOf,
  }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => {
      expectTypeOf(ctx.resource).toEqualTypeOf<string>()
      expectTypeOf(ctx.http).toEqualTypeOf<Context['http']>()
      expectTypeOf(ctx.user).toEqualTypeOf<Context['user']>()
      expectTypeOf(ctx.zonesReference).toEqualTypeOf<Context['zonesReference']>()
      expectTypeOf(ctx).not.toHaveProperty('sourceZone')
      expectTypeOf(ctx).not.toHaveProperty('refresh')
      expectTypeOf(ctx).not.toHaveProperty('success')
      expectTypeOf(ctx).not.toHaveProperty('embedId')
      expectTypeOf(ctx).not.toHaveProperty('embedIds')
      return blocks.callout(ctx.params.id)
    })
    invoices.zone('totals').use((ctx) => {
      expectTypeOf(ctx.embedId).toEqualTypeOf<string | undefined>()
      expectTypeOf(ctx).not.toHaveProperty('redirect')
      expectTypeOf(ctx).not.toHaveProperty('refresh')
      expectTypeOf(ctx).not.toHaveProperty('sourceZone')
      expectTypeOf(ctx).not.toHaveProperty('embedIds')
      return blocks.callout('Totals')
    })
    invoices.action('approve').use((ctx) => {
      expectTypeOf(ctx.sourceZone).toEqualTypeOf<Context['sourceZone']>()
      expectTypeOf(ctx.embedId).toEqualTypeOf<string | undefined>()
      expectTypeOf(ctx).not.toHaveProperty('embedData')
      expectTypeOf(ctx).not.toHaveProperty('embedIds')
      return ctx.refresh()
    })
  })
})

test.group('Types | handlers', () => {
  test('type ContentResult as a single block builder or a list of block builders', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ContentResult>().toEqualTypeOf<BlockBuilderContract | BlockBuilderContract[]>()
  })

  test('allow views to return blocks or redirect and zones to return blocks only', () => {
    const invoices = defineResource('invoices')
    const show = invoices.view('show').use(() => blocks.callout('One'))
    invoices.view('many').use(async () => [blocks.callout('One'), blocks.callout('Two')])
    invoices.view('missing').use((ctx) => ctx.notFound())
    invoices.view('gone').use((ctx) => ctx.redirect(show))
    invoices.zone('totals').use(async () => blocks.callout('Total'))
    invoices.zone('missing').use((ctx) => ctx.notFound())
  })

  test('restrict view and zone results to allowed kinds', () => {
    const invoices = defineResource('invoices')
    const show = invoices.view('show').use(() => blocks.callout('Show'))
    void (() => {
      // @ts-expect-error -- a view returns block builders or a redirect
      invoices.view('index').use(() => 'Invoices')
      // @ts-expect-error -- a view rejects raw protocol block nodes
      invoices.view('raw').use(() => ({ kind: 'callout', title: 'Invoices' }))
      // @ts-expect-error -- a view cannot return a refresh response
      invoices.view('refreshing').use(() => ({ backlit: '0.4.0', type: 'refresh', status: 200 }))
      // @ts-expect-error -- a zone returns block builders
      invoices.zone('totals').use(() => 42)
      // @ts-expect-error -- a zone rejects raw protocol block nodes
      invoices.zone('raw').use(() => ({ kind: 'callout', title: 'Total' }))
      // @ts-expect-error -- a zone cannot return a redirect response
      invoices.zone('redirecting').use(() => ({
        backlit: '0.4.0',
        type: 'redirect',
        status: 200,
        to: { resource: show.resource, view: show.name },
      }))
    })
  })

  test('allow actions to return empty success, refresh, redirect, or nothing and reject block builders', () => {
    const invoices = defineResource('invoices')
    invoices.action('archive').use(async () => {})
    invoices.action('clear').use(() => {})
    invoices.action('ok').use((ctx) => ctx.success())
    invoices.action('approve').use((ctx) => ctx.refresh())
    invoices.action('fail').use((ctx) => ctx.validationError({ note: ['Required'] }))
    void (() => {
      // @ts-expect-error -- actions cannot return block builders
      invoices.action('preview').use(() => blocks.callout('Preview'))
    })
  })

  test('infer the action input from the schema output', ({ expectTypeOf }) => {
    defineResource('invoices')
      .action('approve', ['id'], z.object({ note: z.string(), amount: z.coerce.number() }))
      .use((_ctx, input) => {
        expectTypeOf(input).toEqualTypeOf<{ note: string; amount: number }>()
        return undefined
      })
  })

  test('type the action input as unknown without a schema', ({ expectTypeOf }) => {
    defineResource('invoices')
      .action('archive', ['id'])
      .use((_ctx, input) => {
        expectTypeOf(input).toEqualTypeOf<unknown>()
        return undefined
      })
  })

  test('require action schemas to implement Standard Schema', () => {
    void (() => {
      // @ts-expect-error -- action schemas must implement Standard Schema
      defineResource('invoices').action('approve', ['id'], { note: 'string' })
    })
  })

  test('allow two definitions to reference each other without type annotations', ({
    expectTypeOf,
  }) => {
    const invoices = defineResource('invoices')
    const index = invoices.view('index').use((ctx) => ctx.redirect(show, ['1']))
    const show = invoices.view('show', ['id']).use((ctx) => ctx.redirect(index))
    const approve = invoices
      .action('approve', ['id'])
      .use((ctx) => ctx.refreshZone(payments, [ctx.params.id]))
    const payments = invoices.zone('payments', ['id']).use((ctx) => blocks.callout(ctx.params.id))

    expectTypeOf(index).toEqualTypeOf<ViewDefinition<[]>>()
    expectTypeOf(show).toEqualTypeOf<ViewDefinition<readonly ['id']>>()
    expectTypeOf(approve).toEqualTypeOf<ActionDefinition<readonly ['id'], unknown>>()
    expectTypeOf(payments).toEqualTypeOf<ZoneDefinition<readonly ['id']>>()
  })
})

test.group('Types | ctx helpers', () => {
  test('infer the response type of each context helper', ({ expectTypeOf }) => {
    const invoices = defineResource('invoices')
    const show = invoices.view('show', ['id']).use(() => blocks.callout('Invoice'))
    const totals = invoices.zone('totals').use(() => blocks.callout('Totals'))
    const payments = invoices
      .zone('payments', ['id'])
      .embedData<{ total: number }>()
      .use(() => blocks.callout('Payments'))
    const checkResponseTypes = (ctx: Context) => {
      expectTypeOf(ctx.success()).toEqualTypeOf<ActionSuccessResponse>()
      expectTypeOf(ctx.redirect(show, ['7'])).toEqualTypeOf<RedirectResponse>()
      expectTypeOf(ctx.redirect({ url: 'https://example.com' })).toEqualTypeOf<RedirectResponse>()
      expectTypeOf(ctx.notFound).returns.toEqualTypeOf<never>()
      expectTypeOf(ctx.fail).returns.toEqualTypeOf<never>()
      expectTypeOf(ctx.validationError).returns.toEqualTypeOf<never>()
      expectTypeOf(ctx.refresh()).toEqualTypeOf<RefreshResponse>()
      expectTypeOf(ctx.refreshCurrentZone()).toEqualTypeOf<RefreshResponse>()
      expectTypeOf(ctx.refreshZone(totals)).toEqualTypeOf<RefreshResponse>()
      expectTypeOf(ctx.refreshZone(payments, ['7'])).toEqualTypeOf<RefreshResponse>()
    }
    void checkResponseTypes
  })

  test('reject the wrong number of arguments for a view', () => {
    const invoices = defineResource('invoices')
    const index = invoices.view('index').use(() => blocks.callout('Invoices'))
    const line = invoices.view('line', ['invoiceId', 'lineId']).use(() => blocks.callout('Line'))
    const checkViewArguments = (ctx: Context) => {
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
    void checkViewArguments
  })

  test('reject the wrong number of arguments for a zone', () => {
    const invoices = defineResource('invoices')
    const payments = invoices
      .zone('payments', ['id'])
      .embedData<{ total: number }>()
      .use(() => blocks.callout('Payments'))
    const checkZoneArguments = (ctx: Context) => {
      ctx.refreshZone(payments, ['7'])
      // @ts-expect-error -- the zone takes one arg
      ctx.refreshZone(payments)
      // @ts-expect-error -- the zone takes one arg
      ctx.refreshZone(payments, ['7', '8'])
    }
    void checkZoneArguments
  })

  test('reject a second type parameter on ctx.refreshZone', () => {
    const invoices = defineResource('invoices')
    const payments = invoices
      .zone('payments', ['id'])
      .embedData<{ total: number }>()
      .use(() => blocks.callout('Payments'))
    const checkZoneTypeArguments = (ctx: Context) => {
      /** @ts-expect-error -- refreshZone takes only the Params type parameter */
      ctx.refreshZone<readonly ['id'], { total: number }>(payments, ['7'])
    }
    void checkZoneTypeArguments
  })

  test('reject redirects to zones, actions and objects without a URL', () => {
    const invoices = defineResource('invoices')
    const payments = invoices.zone('payments').use(() => blocks.callout('Payments'))
    const approve = invoices.action('approve').use(() => undefined)
    const checkRedirectTargets = (ctx: Context) => {
      // @ts-expect-error -- a redirect goes to a view
      ctx.redirect(payments)
      // @ts-expect-error -- a redirect goes to a view
      ctx.redirect(approve)
      // @ts-expect-error -- URL redirects require `url`
      ctx.redirect({ href: 'https://example.com' })
    }
    void checkRedirectTargets
  })

  test('reject raw nodes, invalid content and nonnumeric status codes', () => {
    const rawBlock: Block = { kind: 'callout', title: 'Paid' }
    const rawZone: ZoneNode = {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals' },
      slots: { content: [] },
    }
    const rawEmbed: EmbedNode = {
      kind: 'embed',
      id: 'totals',
      zone: rawZone,
    }
    const rawSlot: Slot = [rawBlock]

    const checkResponseArguments = (ctx: Context) => {
      // @ts-expect-error -- ctx.success takes no arguments
      void ctx.success('Paid')
      // @ts-expect-error -- ctx.success takes no arguments
      void ctx.success(blocks.callout('Paid'))
      // @ts-expect-error -- ctx.success takes no arguments
      void ctx.success(rawBlock)
      // @ts-expect-error -- ctx.success takes no arguments
      void ctx.success(rawZone)
      /** @ts-expect-error -- ctx.success takes no arguments */
      void ctx.success(rawEmbed)
      // @ts-expect-error -- ctx.success takes no arguments
      void ctx.success(rawSlot)
      // @ts-expect-error -- the status is a number
      ctx.fail('Locked', '423')
      /** @ts-expect-error -- refreshCurrentZone takes no arguments */
      ctx.refreshCurrentZone('totals')
    }
    void checkResponseArguments
  })

  test('expose response helpers to middleware', () => {
    const requireSignIn: Middleware = async (ctx, next) =>
      ctx.user === undefined ? ctx.fail('Sign in', 401) : next()
    void requireSignIn
  })
})
