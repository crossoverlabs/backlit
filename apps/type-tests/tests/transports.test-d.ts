import { expectTypeOf, test } from 'vitest'
import {
  App,
  defineResource,
  HandlerExecutor,
  isStream,
  type CreateContextOptions,
  type ExecuteChildOptions,
  type HandlerResult,
  type NumberFieldOptions,
  type BacklitResponse,
  type Context,
  type Middleware,
  type Next,
  type ResolvedHandler,
  type ResolverContract,
  type User,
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

test('exports HandlerExecutor, its option/result types, and Context.ancestorZones from built sdk', () => {
  expectTypeOf<App['resolve']>().returns.toEqualTypeOf<Promise<HandlerExecutor | null>>()
  expectTypeOf<Context['ancestorZones']>().toEqualTypeOf<readonly string[]>()
  expectTypeOf<HandlerExecutor['createContext']>()
    .parameter(0)
    .toEqualTypeOf<CreateContextOptions | undefined>()
  expectTypeOf<HandlerExecutor['executeChild']>()
    .parameter(1)
    .toEqualTypeOf<ExecuteChildOptions | undefined>()
  expectTypeOf<HandlerExecutor['execute']>().returns.toEqualTypeOf<Promise<HandlerResult>>()
})
