import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  DefectsProvider,
  E_MISSING_DEFECTS_PROVIDER,
  useDefect,
  type DefectReporter,
} from '../../src/main.ts'

test('takes the reporter of the app and its children', () => {
  expectTypeOf<React.ComponentProps<typeof DefectsProvider>>().toEqualTypeOf<{
    reporter: DefectReporter
    children: React.ReactNode
  }>()
  expectTypeOf(DefectsProvider).returns.toEqualTypeOf<React.ReactElement>()
})

test('refuses a provider with no reporter', () => {
  // @ts-expect-error the provider hands the reporter of the app to the tree
  const element = <DefectsProvider>{null}</DefectsProvider>
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a reporter that takes a string', () => {
  const report = (message: string) => {
    console.warn(message)
  }

  const element = (
    <DefectsProvider
      // @ts-expect-error a reporter takes a defect, not a string
      reporter={report}
    >
      {null}
    </DefectsProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('takes a message or undefined, and returns nothing', () => {
  expectTypeOf(useDefect).parameters.toEqualTypeOf<[message: string | undefined]>()
  expectTypeOf(useDefect).returns.toBeVoid()
})

test('refuses a defect object in place of its message', () => {
  // @ts-expect-error the hook takes the message, and builds the defect itself
  expectTypeOf(useDefect).toBeCallableWith({ message: 'a measurement has no unit' })
})

test('throws E_MISSING_DEFECTS_PROVIDER with a code', () => {
  expectTypeOf(new E_MISSING_DEFECTS_PROVIDER()).toExtend<Error>()
  expectTypeOf(new E_MISSING_DEFECTS_PROVIDER().code).toEqualTypeOf<string>()
})
