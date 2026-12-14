import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type { BooleanField, TextField } from '@usebacklit/protocol'

import {
  BacklitProvider,
  E_MISSING_BACKLIT_PROVIDER,
  useBacklit,
  type BacklitContextValue,
  type BlockRegistry,
  type ComponentRegistry,
  type Defect,
  type DefectReporter,
  type FieldInputProps,
  type FieldValueProps,
  type IconRegistry,
} from '../../src/main.ts'

test('takes the components, the blocks, the icons and the reporter of the app, and its children', () => {
  expectTypeOf<React.ComponentProps<typeof BacklitProvider>>().toEqualTypeOf<{
    components?: ComponentRegistry
    blocks?: BlockRegistry
    icons?: IconRegistry
    onDefect?: DefectReporter
    children: React.ReactNode
  }>()
  expectTypeOf(BacklitProvider).returns.toEqualTypeOf<React.ReactElement>()
})

test('accepts the children alone', () => {
  const element = <BacklitProvider>{null}</BacklitProvider>
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('accepts each prop of the app', () => {
  function PaidBadge({ value }: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>) {
    return value === true ? 'Paid' : null
  }
  const icons: IconRegistry = { check: () => null }
  const report: DefectReporter = (defect: Defect) => {
    console.warn(defect.message)
  }

  const element = (
    <BacklitProvider components={{ booleanSummary: PaidBadge }} icons={icons} onDefect={report}>
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a provider with no children', () => {
  // @ts-expect-error the provider wraps the tree of the app
  const element = <BacklitProvider />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a key that is not a field component', () => {
  function PaidBadge(_props: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>) {
    return null
  }

  const element = (
    <BacklitProvider
      // @ts-expect-error 'booleanSumary' is not a key of the registry
      components={{ booleanSumary: PaidBadge }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a component of another kind', () => {
  function TextBadge(_props: FieldValueProps<Extract<TextField, { role: 'summary' }>>) {
    return null
  }

  const element = (
    <BacklitProvider
      components={{
        // @ts-expect-error a text component cannot draw a boolean
        booleanSummary: TextBadge,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a component of another role', () => {
  function PaidToggle(_props: FieldInputProps<Extract<BooleanField, { role: 'input' }>>) {
    return null
  }

  const element = (
    <BacklitProvider
      components={{
        // @ts-expect-error an input component edits a value, and a summary component shows it
        booleanSummary: PaidToggle,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a reporter that takes a string', () => {
  const report = (message: string) => {
    console.warn(message)
  }

  const element = (
    <BacklitProvider
      // @ts-expect-error a reporter takes a defect, not a string
      onDefect={report}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('gives the components and the blocks through useBacklit', () => {
  expectTypeOf(useBacklit).returns.toEqualTypeOf<BacklitContextValue>()
  expectTypeOf<BacklitContextValue>().toEqualTypeOf<{
    components: ComponentRegistry
    blocks: BlockRegistry
  }>()
})

test('throws E_MISSING_BACKLIT_PROVIDER with a code', () => {
  expectTypeOf(new E_MISSING_BACKLIT_PROVIDER()).toExtend<Error>()
  expectTypeOf(new E_MISSING_BACKLIT_PROVIDER().code).toEqualTypeOf<string>()
})
