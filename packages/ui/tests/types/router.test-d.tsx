import { expectTypeOf, test } from 'vitest'

import {
  useNavigationBlocker,
  useRouter,
  type LinkProps,
  type NavigationBlocker,
  type RouterAdapterContract,
} from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'
import { nextRouter } from '../../src/routers/next_router.tsx'
import { tanstackRouter } from '../../src/routers/tanstack_router.tsx'

test('ui gives the router adapter of the provider through useRouter', () => {
  expectTypeOf(useRouter).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useRouter).returns.toEqualTypeOf<RouterAdapterContract>()
})

test('ui gives the navigation blocker, which takes shouldBlock and gives a NavigationBlocker', () => {
  expectTypeOf(useNavigationBlocker).parameters.toEqualTypeOf<[shouldBlock: boolean]>()
  expectTypeOf(useNavigationBlocker).returns.toEqualTypeOf<NavigationBlocker>()
  expectTypeOf<NavigationBlocker>().toEqualTypeOf<{
    isBlocked: boolean
    proceed(): void
    cancel(): void
  }>()
})

test('the navigation blocker refuses a shouldBlock that is not a boolean', () => {
  // @ts-expect-error `shouldBlock` is true while the page has unsaved changes
  useNavigationBlocker('dirty')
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

test('RouterAdapterContract returns raw search string from useLocation and accepts replace and scroll on useNavigate', () => {
  expectTypeOf<ReturnType<RouterAdapterContract['useLocation']>>().toEqualTypeOf<{
    pathname: string
    search: string
  }>()
  expectTypeOf<ReturnType<RouterAdapterContract['useNavigate']>>().toEqualTypeOf<
    (to: string, options?: { replace?: boolean; scroll?: boolean }) => void
  >()
})
