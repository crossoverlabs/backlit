import { expectTypeOf, test } from 'vitest'
import {
  App,
  Context,
  defineResource,
  HandlerExecutor,
  isStream,
  ZonesReference,
  type BacklitResponse,
  type CreateContextOptions,
  type ExecuteChildOptions,
  type HandlerResult,
  type Middleware,
  type Next,
  type NumberFieldOptions,
  type ResolvedHandler,
  type ResolverContract,
  type User,
  type ZoneNode,
} from '@usebacklit/sdk'
import * as sdk from '@usebacklit/sdk'
import { NODE_FOR } from '@usebacklit/sdk/symbols'
import type { NumberFieldOptions as SubpathNumberFieldOptions } from '@usebacklit/sdk/types'

import '../src/context.ts'

test('adds the merged fields to User', () => {
  expectTypeOf<User>().toEqualTypeOf<{ id: number; email: string }>()
})

test('ctx.user in middleware has the app’s User type or is undefined', () => {
  const auth: Middleware = async (ctx, next) => {
    expectTypeOf(ctx.user).toEqualTypeOf<{ id: number; email: string } | undefined>()
    expectTypeOf(ctx.user?.email).toEqualTypeOf<string | undefined>()
    expectTypeOf(next).toEqualTypeOf<Next>()
    return next()
  }
  void auth
})

test('adds the merged value to Context', () => {
  expectTypeOf<Context['tenant']>().toEqualTypeOf<string | undefined>()
  const tenant: Middleware = async (ctx, next) => {
    ctx.tenant = ctx.http?.headers.get('x-tenant') ?? 'none'
    return next()
  }
  void tenant
})

test('refuses a user that does not have the merged fields', () => {
  const login: Middleware = async (ctx, next) => {
    // @ts-expect-error -- the app merged `email` into `User`, so a user needs it
    ctx.user = { id: 1 }
    return next()
  }
  void login
})

test('accepts a custom resolver and types merged Context fields in resource handlers', () => {
  const invoices = defineResource('invoices')
  invoices.action('approve', ['id']).use(async (ctx) => {
    expectTypeOf(ctx).toExtend<Context>()
    expectTypeOf(ctx.tenant).toEqualTypeOf<string | undefined>()
    expectTypeOf(ctx.params).toEqualTypeOf<{ readonly id: string }>()
    expectTypeOf(ctx.args).toEqualTypeOf<[string]>()
    // @ts-expect-error -- the handler declares only `id`
    void ctx.params.slug
    return { backlit: '0.3.0', type: 'success', status: 200 }
  })

  const resolver: ResolverContract = {
    resolve: async () => {
      const handler: ResolvedHandler = {
        isPublic: false,
        execute: async (ctx) => {
          expectTypeOf(ctx.tenant).toEqualTypeOf<string | undefined>()
          return { backlit: '0.3.0', type: 'success', status: 200 }
        },
      }
      return handler
    },
  }
  expectTypeOf(new App(resolver)).toEqualTypeOf<App>()
})

test('narrows the result of next with isStream', () => {
  const checkResponseType: Middleware = async (_ctx, next) => {
    const result = await next()
    if (isStream(result)) {
      expectTypeOf(result).toEqualTypeOf<AsyncIterable<BacklitResponse>>()
    } else {
      expectTypeOf(result).toEqualTypeOf<BacklitResponse>()
    }
    return result
  }
  void checkResponseType
})

test('@usebacklit/sdk and @usebacklit/sdk/types export the same NumberFieldOptions type', () => {
  expectTypeOf<SubpathNumberFieldOptions>().toEqualTypeOf<NumberFieldOptions>()
})

test('@usebacklit/sdk/symbols exports NODE_FOR and the package root omits it', () => {
  expectTypeOf(NODE_FOR).toBeSymbol()
  expectTypeOf(sdk).not.toHaveProperty('NODE_FOR')
})

test('exports HandlerExecutor, unified CreateContextOptions, and ZonesReference from built sdk', () => {
  expectTypeOf<App['resolve']>().returns.toEqualTypeOf<Promise<HandlerExecutor | null>>()
  expectTypeOf<ConstructorParameters<typeof Context>>().toEqualTypeOf<[CreateContextOptions]>()
  expectTypeOf<HandlerExecutor['createContext']>()
    .parameter(0)
    .toEqualTypeOf<
      Pick<CreateContextOptions, 'http' | 'user' | 'onDefect' | 'sourceZone'> | undefined
    >()
  expectTypeOf<HandlerExecutor['executeChild']>()
    .parameter(1)
    .toEqualTypeOf<ExecuteChildOptions | undefined>()
  expectTypeOf<HandlerExecutor['execute']>().returns.toEqualTypeOf<Promise<HandlerResult>>()
  expectTypeOf<Context['zonesReference']>().toEqualTypeOf<ZonesReference>()
  expectTypeOf<ConstructorParameters<typeof ZonesReference>>().toEqualTypeOf<[]>()
  expectTypeOf<ZonesReference['has']>().toEqualTypeOf<(resource: string, zone: string) => boolean>()
  expectTypeOf<ZonesReference['assertNotCircular']>().toEqualTypeOf<
    (resource: string, zone: string) => void
  >()
  expectTypeOf<ZonesReference['track']>().toEqualTypeOf<(resource: string, zone: string) => void>()
  expectTypeOf<ZonesReference['toArray']>().toEqualTypeOf<() => readonly string[]>()
  expectTypeOf<ZonesReference['clone']>().toEqualTypeOf<() => ZonesReference>()

  const checkReadonlyZonesReference = (ctx: Context) => {
    // @ts-expect-error -- zonesReference is read-only on Context
    ctx.zonesReference = new ZonesReference()
  }
  void checkReadonlyZonesReference

  void (() => {
    // @ts-expect-error -- CreateContextOptions requires `isPublic`
    const missingPublic: CreateContextOptions = {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
    }
    void missingPublic
  })
})

test('parameterizes ResolvedHandler and HandlerExecutor over the handler return type in built sdk', () => {
  expectTypeOf<ResolvedHandler>().toEqualTypeOf<ResolvedHandler<HandlerResult>>()
  expectTypeOf<HandlerExecutor>().toEqualTypeOf<HandlerExecutor<HandlerResult>>()
  expectTypeOf<ResolvedHandler<ZoneNode>['execute']>().toEqualTypeOf<
    (ctx: Context, input?: unknown) => Promise<ZoneNode> | ZoneNode
  >()

  const zoneHandler: ResolvedHandler<ZoneNode> = {
    isPublic: false,
    execute: async () => ({
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals' },
      slots: { content: [] },
    }),
  }

  const nodeExecutor = new HandlerExecutor(
    { kind: 'zone', resource: 'invoices', name: 'totals', args: [] },
    zoneHandler
  )
  expectTypeOf(nodeExecutor).toEqualTypeOf<HandlerExecutor<ZoneNode>>()
  expectTypeOf(nodeExecutor.execute).returns.toEqualTypeOf<Promise<ZoneNode | BacklitResponse>>()
  expectTypeOf(nodeExecutor.executeChild).returns.toEqualTypeOf<
    Promise<ZoneNode | BacklitResponse>
  >()

  const renderExecutor = new HandlerExecutor<ZoneNode | BacklitResponse>(
    { kind: 'zone', resource: 'invoices', name: 'totals', args: [] },
    {
      isPublic: false,
      execute: async (): Promise<ZoneNode | BacklitResponse> => ({
        kind: 'zone',
        address: { resource: 'invoices', zone: 'totals' },
        slots: { content: [] },
      }),
    }
  )
  expectTypeOf(renderExecutor.execute).returns.toEqualTypeOf<Promise<ZoneNode | BacklitResponse>>()
  expectTypeOf(renderExecutor.executeChild).returns.toEqualTypeOf<
    Promise<ZoneNode | BacklitResponse>
  >()

  const checkExecutorNarrowing = async (ctx: Context) => {
    const result = await nodeExecutor.executeChild(ctx)
    // @ts-expect-error -- executeChild may return a 401 BacklitResponse
    const asZoneNode: ZoneNode = result
    void asZoneNode

    const invalidHandler: ResolvedHandler<ZoneNode> = {
      isPublic: false,
      // @ts-expect-error -- handler return type must match ResolvedHandler Result
      execute: async () => 'not-a-zone-node',
    }
    void invalidHandler

    new HandlerExecutor<ZoneNode>(
      { kind: 'zone', resource: 'invoices', name: 'totals', args: [] },
      {
        isPublic: false,
        // @ts-expect-error -- handler return type must match HandlerExecutor Result
        execute: async () => 'not-a-zone-node',
      }
    )
  }
  void checkExecutorNarrowing
})
