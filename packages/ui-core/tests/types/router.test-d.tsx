import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  createMemoryRouter,
  type E_MISSING_ROUTER_PROVIDER,
  RouterProvider,
  useNavigationBlocker,
  useRouter,
  type LinkProps,
  type NavigationBlocker,
  type RouterAdapterContract,
} from '../../src/main.ts'

test('a router adapter has Link, useLocation, useNavigate, useIsNavigating and useNavigationBlocker', () => {
  expectTypeOf<RouterAdapterContract['Link']>().toEqualTypeOf<React.ComponentType<LinkProps>>()
  expectTypeOf<ReturnType<RouterAdapterContract['useLocation']>>().toEqualTypeOf<{
    pathname: string
    search: string
  }>()
  expectTypeOf<ReturnType<RouterAdapterContract['useNavigate']>>().toEqualTypeOf<
    (to: string, options?: { replace?: boolean; scroll?: boolean }) => void
  >()
  expectTypeOf<ReturnType<RouterAdapterContract['useIsNavigating']>>().toEqualTypeOf<boolean>()
  expectTypeOf<RouterAdapterContract['useNavigationBlocker']>().parameters.toEqualTypeOf<
    [shouldBlock: boolean]
  >()
  expectTypeOf<
    ReturnType<RouterAdapterContract['useNavigationBlocker']>
  >().toEqualTypeOf<NavigationBlocker>()
})

test('a Link takes to, children, className, style and aria-current', () => {
  expectTypeOf<LinkProps>().toEqualTypeOf<{
    'to': string
    'children': React.ReactNode
    'className'?: string
    'style'?: React.CSSProperties
    'aria-current'?: 'page' | undefined
  }>()
})

test('a Link refuses href in place of to', () => {
  const { Link } = useRouter()
  // @ts-expect-error a Link takes the path as `to`
  const element = <Link href="/invoices">Invoices</Link>
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('a Link refuses an aria-current other than "page"', () => {
  const { Link } = useRouter()
  const element = (
    // @ts-expect-error a Link marks only the current page
    <Link to="/invoices" aria-current="step">
      Invoices
    </Link>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('a navigation blocker gives isBlocked, proceed and cancel', () => {
  expectTypeOf<NavigationBlocker>().toEqualTypeOf<{
    isBlocked: boolean
    proceed(): void
    cancel(): void
  }>()
})

test('an adapter with no useNavigationBlocker is not a router adapter', () => {
  expectTypeOf<
    Omit<RouterAdapterContract, 'useNavigationBlocker'>
  >().not.toExtend<RouterAdapterContract>()
})

test('an adapter that gives search as URLSearchParams is not a router adapter', () => {
  type SearchParamsLocation = Omit<RouterAdapterContract, 'useLocation'> & {
    useLocation(): { pathname: string; search: URLSearchParams }
  }
  expectTypeOf<SearchParamsLocation>().not.toExtend<RouterAdapterContract>()
})

test('the provider takes the router of the app, an optional basePath, and its children', () => {
  expectTypeOf<React.ComponentProps<typeof RouterProvider>>().toEqualTypeOf<{
    router: RouterAdapterContract
    basePath?: string | undefined
    children: React.ReactNode
  }>()
  expectTypeOf(RouterProvider).returns.toEqualTypeOf<React.ReactElement>()
})

test('the provider refuses no router', () => {
  // @ts-expect-error the app always gives a router
  const element = <RouterProvider>{null}</RouterProvider>
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('useRouter gives the router adapter', () => {
  expectTypeOf(useRouter).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useRouter).returns.toEqualTypeOf<RouterAdapterContract>()
})

test('E_MISSING_ROUTER_PROVIDER is an error with a code', () => {
  expectTypeOf<InstanceType<typeof E_MISSING_ROUTER_PROVIDER>>().toExtend<
    Error & { code: string }
  >()
})

test('useNavigationBlocker takes shouldBlock, and gives a NavigationBlocker', () => {
  expectTypeOf(useNavigationBlocker).parameters.toEqualTypeOf<[shouldBlock: boolean]>()
  expectTypeOf(useNavigationBlocker).returns.toEqualTypeOf<NavigationBlocker>()
})

test('useNavigationBlocker refuses a shouldBlock that is not a boolean', () => {
  // @ts-expect-error `shouldBlock` is true or false
  expectTypeOf(useNavigationBlocker).toBeCallableWith('dirty')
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
