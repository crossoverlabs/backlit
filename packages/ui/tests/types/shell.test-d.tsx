import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  DefaultShell,
  useNavigation,
  useIsBacklitBusy,
  type NavigationEntry,
  type ShellNavigationEntry,
} from '../../src/main.ts'

test('DefaultShell takes optional transformNavigation, sidebarOpen and onSidebarOpenChange, and required children', () => {
  expectTypeOf<React.ComponentProps<typeof DefaultShell>>().toEqualTypeOf<{
    transformNavigation?: (entries: NavigationEntry[]) => NavigationEntry[]
    sidebarOpen?: boolean
    onSidebarOpenChange?: (open: boolean) => void
    children: React.ReactNode
  }>()
  expectTypeOf(DefaultShell).returns.toEqualTypeOf<React.ReactElement>()
})

test('DefaultShell accepts children alone and all optional props', () => {
  const minimal = <DefaultShell>{null}</DefaultShell>
  expectTypeOf(minimal).toEqualTypeOf<React.JSX.Element>()

  const full = (
    <DefaultShell
      transformNavigation={(entries) => [...entries, { label: 'Reports', to: '/reports' }]}
      sidebarOpen={true}
      onSidebarOpenChange={(_open: boolean) => {}}
    >
      <p>Content</p>
    </DefaultShell>
  )
  expectTypeOf(full).toEqualTypeOf<React.JSX.Element>()
})

test('DefaultShell refuses missing children or invalid prop types', () => {
  // @ts-expect-error DefaultShell renders its children inside the content panel
  ;<DefaultShell />

  // @ts-expect-error transformNavigation is a transform function, not a static array
  ;<DefaultShell transformNavigation={[{ label: 'Reports', to: '/reports' }]}>{null}</DefaultShell>

  // @ts-expect-error sidebarOpen is a boolean
  ;<DefaultShell sidebarOpen="open">{null}</DefaultShell>

  // @ts-expect-error onSidebarOpenChange receives a boolean
  ;<DefaultShell onSidebarOpenChange={(_open: string) => {}}>{null}</DefaultShell>
})

test('re-exports useNavigation, useIsBacklitBusy, NavigationEntry and ShellNavigationEntry from ui', () => {
  expectTypeOf<NavigationEntry>().toEqualTypeOf<{ label: string; to: string }>()
  expectTypeOf<ShellNavigationEntry>().toEqualTypeOf<{
    label: string
    to: string
    active: boolean
  }>()
  expectTypeOf(useNavigation).toEqualTypeOf<
    (
      transformNavigation?: (entries: NavigationEntry[]) => NavigationEntry[]
    ) => ShellNavigationEntry[]
  >()
  expectTypeOf(useIsBacklitBusy).toEqualTypeOf<() => boolean>()
})

test('refuses invalid arguments to useNavigation and useIsBacklitBusy', () => {
  // @ts-expect-error useNavigation takes a transform function, not an array
  useNavigation([{ label: 'Reports', to: '/reports' }])

  // @ts-expect-error useIsBacklitBusy takes no arguments
  useIsBacklitBusy(true)
})
