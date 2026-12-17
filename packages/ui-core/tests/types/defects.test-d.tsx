import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  DefectsProvider,
  E_MISSING_DEFECTS_PROVIDER,
  useReportDefect,
  useDefect,
  type DefectReporter,
} from '../../src/main.ts'

test('accepts a defect reporter and children', () => {
  expectTypeOf<React.ComponentProps<typeof DefectsProvider>>().toEqualTypeOf<{
    reporter: DefectReporter
    children: React.ReactNode
  }>()
  expectTypeOf(DefectsProvider).returns.toEqualTypeOf<React.ReactElement>()
})

test('requires a reporter on the provider', () => {
  // @ts-expect-error the provider hands the reporter of the app to the tree
  const element = <DefectsProvider>{null}</DefectsProvider>
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a reporter that takes a string', () => {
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

test('accepts a message or undefined and returns void', () => {
  expectTypeOf(useDefect).toEqualTypeOf<typeof useReportDefect>()
  expectTypeOf(useReportDefect).parameters.toEqualTypeOf<[message: string | undefined]>()
  expectTypeOf(useReportDefect).returns.toBeVoid()
})

test('rejects a defect object in place of its message', () => {
  // @ts-expect-error the hook takes the message, and builds the defect itself
  expectTypeOf(useReportDefect).toBeCallableWith({ message: 'a measurement has no unit' })
})

test('E_MISSING_DEFECTS_PROVIDER extends Error and has a string code', () => {
  expectTypeOf(new E_MISSING_DEFECTS_PROVIDER()).toExtend<Error>()
  expectTypeOf(new E_MISSING_DEFECTS_PROVIDER().code).toEqualTypeOf<string>()
})
