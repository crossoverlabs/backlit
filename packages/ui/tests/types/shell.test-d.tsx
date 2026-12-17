import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  DefaultShell,
  useNavigation,
  useProgress,
  type NavigationEntry,
  type ShellEntry,
} from '../../src/main.ts'

test('DefaultShell takes optional navigation, sidebarOpen and onSidebarOpenChange, and required children', () => {
  expectTypeOf<React.ComponentProps<typeof DefaultShell>>().toEqualTypeOf<{
    navigation?: (entries: NavigationEntry[]) => NavigationEntry[]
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
      navigation={(entries) => [...entries, { label: 'Reports', to: '/reports' }]}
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

  // @ts-expect-error navigation is a transform function, not a static array
  ;<DefaultShell navigation={[{ label: 'Reports', to: '/reports' }]}>{null}</DefaultShell>

  // @ts-expect-error sidebarOpen is a boolean
  ;<DefaultShell sidebarOpen="open">{null}</DefaultShell>

  // @ts-expect-error onSidebarOpenChange receives a boolean
  ;<DefaultShell onSidebarOpenChange={(_open: string) => {}}>{null}</DefaultShell>
})

test('re-exports useNavigation, useProgress, NavigationEntry and ShellEntry from ui', () => {
  expectTypeOf<NavigationEntry>().toEqualTypeOf<{ label: string; to: string }>()
  expectTypeOf<ShellEntry>().toEqualTypeOf<{ label: string; to: string; active: boolean }>()
  expectTypeOf(useNavigation).toEqualTypeOf<
    (navigation?: (entries: NavigationEntry[]) => NavigationEntry[]) => ShellEntry[]
  >()
  expectTypeOf(useProgress).toEqualTypeOf<() => boolean>()
})

test('refuses invalid arguments to useNavigation and useProgress', () => {
  // @ts-expect-error useNavigation takes a transform function, not an array
  useNavigation([{ label: 'Reports', to: '/reports' }])

  // @ts-expect-error useProgress takes no arguments
  useProgress(true)
})
