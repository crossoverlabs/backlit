import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  createDefectReporter,
  DefectsProvider,
  E_MISSING_DEFECTS_PROVIDER,
  useReportDefect,
  useDefect,
  type Defect,
  type DefectReporter,
} from '../../src/main.ts'

test('accepts a defect message or undefined and returns void', () => {
  expectTypeOf(useDefect).toEqualTypeOf<typeof useReportDefect>()
  expectTypeOf(useReportDefect).parameters.toEqualTypeOf<[message: string | undefined]>()
  expectTypeOf(useReportDefect).returns.toBeVoid()
})

test('rejects a defect object in place of its message', () => {
  // @ts-expect-error the hook takes the message, and builds the defect itself
  expectTypeOf(useReportDefect).toBeCallableWith({ message: 'a measurement has no unit' })
})

test('creates a reporter that the app passes to a provider', () => {
  expectTypeOf(createDefectReporter).parameters.toEqualTypeOf<[]>()
  expectTypeOf(createDefectReporter()).toEqualTypeOf<DefectReporter>()
})

test('rejects a defect that is not an object with a message', () => {
  const report = createDefectReporter()

  // @ts-expect-error a defect is an object with a message, not a string
  expectTypeOf(report).toBeCallableWith('no component for role "print"')
})

test('accepts a defect reporter and children', () => {
  expectTypeOf<React.ComponentProps<typeof DefectsProvider>>().toEqualTypeOf<{
    reporter: DefectReporter
    children: React.ReactNode
  }>()
  expectTypeOf(DefectsProvider).returns.toEqualTypeOf<React.ReactElement>()
})

test('accepts a custom reporter that collects defects', () => {
  const defects: Defect[] = []
  const element = (
    <DefectsProvider
      reporter={(defect) => {
        defects.push(defect)
      }}
    >
      {null}
    </DefectsProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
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

test('E_MISSING_DEFECTS_PROVIDER extends Error and has a string code', () => {
  expectTypeOf(new E_MISSING_DEFECTS_PROVIDER()).toExtend<Error>()
  expectTypeOf(new E_MISSING_DEFECTS_PROVIDER().code).toEqualTypeOf<string>()
})

test('rejects a message for E_MISSING_DEFECTS_PROVIDER', () => {
  // @ts-expect-error the error writes its own message
  expectTypeOf(new E_MISSING_DEFECTS_PROVIDER('no provider')).toExtend<Error>()
})
