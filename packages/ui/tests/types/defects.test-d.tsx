import { expectTypeOf, test } from 'vitest'

import { useReportDefect, type Defect, type DefectReporter } from '../../src/main.ts'

test('accepts a defect message or undefined and returns void', () => {
  expectTypeOf(useReportDefect).parameters.toEqualTypeOf<[message: string | undefined]>()
  expectTypeOf(useReportDefect).returns.toBeVoid()
})

test('rejects a defect object in place of its message', () => {
  // @ts-expect-error the hook takes the message, and builds the defect itself
  expectTypeOf(useReportDefect).toBeCallableWith({ message: 'a measurement has no unit' })
})

test('types Defect and DefectReporter', () => {
  expectTypeOf<Defect>().toEqualTypeOf<{ message: string }>()
  expectTypeOf<DefectReporter>().toEqualTypeOf<(defect: Defect) => void>()
})
