import { expectTypeOf, test } from 'vitest'

import { createDefectReporter, type Defect, type DefectReporter } from '../../src/main.ts'

test('gives a defect with a message', () => {
  expectTypeOf<Defect>().toEqualTypeOf<{ message: string }>()
})

test('takes a defect, and returns nothing', () => {
  expectTypeOf<DefectReporter>().toEqualTypeOf<(defect: Defect) => void>()
})

test('creates a reporter', () => {
  expectTypeOf(createDefectReporter).parameters.toEqualTypeOf<[]>()
  expectTypeOf(createDefectReporter()).toEqualTypeOf<DefectReporter>()
})

test('accepts a reporter of the app that collects the defects', () => {
  const defects: Defect[] = []
  const collect: DefectReporter = (defect) => {
    defects.push(defect)
  }

  expectTypeOf(collect).toBeCallableWith({ message: 'no component for role "print"' })
})

test('refuses a defect that is not an object with a message', () => {
  const report = createDefectReporter()

  // @ts-expect-error a defect is an object with a message, not a string
  expectTypeOf(report).toBeCallableWith('no component for role "print"')
  // @ts-expect-error the message of a defect is a string
  expectTypeOf(report).toBeCallableWith({ message: 3 })
  // @ts-expect-error a defect has a message
  expectTypeOf(report).toBeCallableWith({})
})
