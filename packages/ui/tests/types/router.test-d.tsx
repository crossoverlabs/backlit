import { expectTypeOf, test } from 'vitest'

import {
  useLeaveWarning,
  useRouter,
  type Blocker,
  type LinkProps,
  type RouterAdapterContract,
} from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'
import { nextRouter } from '../../src/routers/next_router.tsx'
import { tanstackRouter } from '../../src/routers/tanstack_router.tsx'

test('ui gives the router adapter of the provider through useRouter', () => {
  expectTypeOf(useRouter).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useRouter).returns.toEqualTypeOf<RouterAdapterContract>()
})

test('ui gives the leave warning, which takes when and gives a blocker', () => {
  expectTypeOf(useLeaveWarning).parameters.toEqualTypeOf<[when: boolean]>()
  expectTypeOf(useLeaveWarning).returns.toEqualTypeOf<Blocker>()
  expectTypeOf<Blocker>().toEqualTypeOf<{ blocked: boolean; proceed(): void; reset(): void }>()
})

test('the leave warning refuses a when that is not a boolean', () => {
  // @ts-expect-error `when` is true while the page has unsaved changes
  useLeaveWarning('dirty')
})

test('ui gives the props of the Link of an adapter', () => {
  expectTypeOf<LinkProps['to']>().toEqualTypeOf<string>()
  expectTypeOf<LinkProps['aria-current']>().toEqualTypeOf<'page' | undefined>()
})

test('createMemoryRouter takes a path, and gives a router adapter', () => {
  expectTypeOf(createMemoryRouter).parameters.toEqualTypeOf<[path: string]>()
  expectTypeOf(createMemoryRouter).returns.toEqualTypeOf<RouterAdapterContract>()
})

test('createMemoryRouter refuses no path', () => {
  // @ts-expect-error the router starts at a path, such as "/"
  createMemoryRouter()
})

test('createMemoryRouter refuses a path that is not a string', () => {
  // @ts-expect-error a path is a string, such as "/invoices"
  createMemoryRouter(42)
})

test('the TanStack Router adapter and the Next.js adapter are router adapters', () => {
  expectTypeOf(tanstackRouter).toEqualTypeOf<RouterAdapterContract>()
  expectTypeOf(nextRouter).toEqualTypeOf<RouterAdapterContract>()
})
