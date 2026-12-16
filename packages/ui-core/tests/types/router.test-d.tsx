import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  RouterProvider,
  useLeaveWarning,
  useRouter,
  type Blocker,
  type LinkProps,
  type RouterAdapter,
} from '../../src/main.ts'

test('a router adapter has Link, useLocation, useNavigate, usePending and useBlocker', () => {
  expectTypeOf<RouterAdapter['Link']>().toEqualTypeOf<React.ComponentType<LinkProps>>()
  expectTypeOf<ReturnType<RouterAdapter['useLocation']>>().toEqualTypeOf<{
    pathname: string
    search: URLSearchParams
  }>()
  expectTypeOf<ReturnType<RouterAdapter['useNavigate']>>().toEqualTypeOf<
    (to: string, options?: { replace?: boolean }) => void
  >()
  expectTypeOf<ReturnType<RouterAdapter['usePending']>>().toEqualTypeOf<boolean>()
  expectTypeOf<RouterAdapter['useBlocker']>().parameters.toEqualTypeOf<[when: boolean]>()
  expectTypeOf<ReturnType<RouterAdapter['useBlocker']>>().toEqualTypeOf<Blocker>()
})

test('a Link takes to, children, className, style and aria-current', () => {
  expectTypeOf<LinkProps>().toEqualTypeOf<{
    'to': string
    'children': React.ReactNode
    'className'?: string
    'style'?: React.CSSProperties
    'aria-current'?: 'page'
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

test('a blocker gives blocked, proceed and reset', () => {
  expectTypeOf<Blocker>().toEqualTypeOf<{
    blocked: boolean
    proceed(): void
    reset(): void
  }>()
})

test('an adapter with no useBlocker is not a router adapter', () => {
  expectTypeOf<Omit<RouterAdapter, 'useBlocker'>>().not.toExtend<RouterAdapter>()
})

test('an adapter that gives search as a string is not a router adapter', () => {
  type StringSearch = Omit<RouterAdapter, 'useLocation'> & {
    useLocation(): { pathname: string; search: string }
  }
  expectTypeOf<StringSearch>().not.toExtend<RouterAdapter>()
})

test('the provider takes the router of the app and its children', () => {
  expectTypeOf<React.ComponentProps<typeof RouterProvider>>().toEqualTypeOf<{
    router: RouterAdapter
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
  expectTypeOf(useRouter).returns.toEqualTypeOf<RouterAdapter>()
})

test('useLeaveWarning takes when, and gives a blocker', () => {
  expectTypeOf(useLeaveWarning).parameters.toEqualTypeOf<[when: boolean]>()
  expectTypeOf(useLeaveWarning).returns.toEqualTypeOf<Blocker>()
})

test('useLeaveWarning refuses a when that is not a boolean', () => {
  // @ts-expect-error `when` is true or false
  expectTypeOf(useLeaveWarning).toBeCallableWith('dirty')
})
