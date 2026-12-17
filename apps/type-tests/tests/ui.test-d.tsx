import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type { BooleanField, TextField } from '@usebacklit/protocol'
import {
  BacklitProvider,
  builtinComponents,
  DefaultShell,
  FieldInput,
  FieldValue,
  useNavigation,
  useIsBacklitBusy,
  type ComponentRegistry,
  type FieldInputProps,
  type FieldValueProps,
  type NavigationEntry,
  type ShellNavigationEntry,
} from '@usebacklit/ui'
import { createMemoryRouter } from '@usebacklit/ui/memory-router'

import { components } from '../src/components.tsx'
import type { RatingField } from '../src/protocol.ts'

test('adds a key for the merged kind and for the merged role', () => {
  expectTypeOf<NonNullable<ComponentRegistry['ratingSummary']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<RatingField, { role: 'summary' }>>>
  >()
  expectTypeOf<NonNullable<ComponentRegistry['ratingInput']>>().toEqualTypeOf<
    React.ComponentType<FieldInputProps<Extract<RatingField, { role: 'input' }>>>
  >()
  expectTypeOf<NonNullable<ComponentRegistry['booleanPrint']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<BooleanField, { role: 'print' }>>>
  >()
  expectTypeOf<NonNullable<ComponentRegistry['textPrint']>>().toEqualTypeOf<
    React.ComponentType<FieldValueProps<Extract<TextField, { role: 'print' }>>>
  >()
})

test('BacklitProvider accepts the app’s component registry', () => {
  const element = (
    <BacklitProvider router={createMemoryRouter('/')} endpoint="/backlit" components={components}>
      {null}
    </BacklitProvider>
  )

  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('includes dot, check and badge in the props of the built-in boolean summary component', () => {
  expectTypeOf(builtinComponents.booleanSummary)
    .parameter(0)
    .toEqualTypeOf<FieldValueProps<Extract<BooleanField, { role: 'summary' }>>>()
  expectTypeOf<
    FieldValueProps<Extract<BooleanField, { role: 'summary' }>>['field']['variant']
  >().toEqualTypeOf<'check' | 'badge' | 'dot'>()
})

test('refuses a component of the merged kind under the key of another role', () => {
  function RatingInput(_props: FieldInputProps<Extract<RatingField, { role: 'input' }>>) {
    return null
  }

  const registry: ComponentRegistry = {
    // @ts-expect-error an input component edits a value, and a summary component shows it
    ratingSummary: RatingInput,
  }
  expectTypeOf(registry).toEqualTypeOf<ComponentRegistry>()
})

test('checks which rating and print nodes FieldValue and FieldInput accept', () => {
  const summary = {} as Extract<RatingField, { role: 'summary' }>
  const input = {} as Extract<RatingField, { role: 'input' }>
  const printed = {} as Extract<BooleanField, { role: 'print' }>

  expectTypeOf(<FieldValue field={summary} value={4} />).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(<FieldValue field={printed} value />).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(<FieldInput field={input} name="rating" />).toEqualTypeOf<React.JSX.Element>()
  // @ts-expect-error a node in the input role edits a value, so FieldInput renders it
  expectTypeOf(<FieldValue field={input} value={4} />).toEqualTypeOf<React.JSX.Element>()
  // @ts-expect-error a node in the print role shows a value, so FieldValue renders it
  expectTypeOf(<FieldInput field={printed} name="isPaid" />).toEqualTypeOf<React.JSX.Element>()
})

test('a text badge accepts the custom brand tone', () => {
  const node: Extract<TextField, { role: 'summary' }> = {
    kind: 'text',
    name: 'plan',
    label: 'Plan',
    role: 'summary',
    variant: 'badge',
    tone: 'brand',
  }

  expectTypeOf(<FieldValue field={node} value="Pro" />).toEqualTypeOf<React.JSX.Element>()
})

test('renders DefaultShell and its navigation and busy state hooks from the built ui package', () => {
  function AppShell({ children }: { children: React.ReactNode }) {
    const entries = useNavigation((items) => [...items, { label: 'Reports', to: '/reports' }])
    const isBusy = useIsBacklitBusy()

    expectTypeOf(entries).toEqualTypeOf<ShellNavigationEntry[]>()
    expectTypeOf(isBusy).toEqualTypeOf<boolean>()

    return (
      <DefaultShell
        transformNavigation={(items: NavigationEntry[]) => [
          ...items,
          { label: 'Reports', to: '/reports' },
        ]}
        sidebarOpen
        onSidebarOpenChange={(_open: boolean) => {}}
      >
        {children}
      </DefaultShell>
    )
  }

  const element = (
    <BacklitProvider router={createMemoryRouter('/')} endpoint="/backlit" components={components}>
      <AppShell>{null}</AppShell>
    </BacklitProvider>
  )

  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})
