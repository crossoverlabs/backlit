import { expect, test } from 'vitest'

// beacon-allow ui-design-tests: the task (T-080) asks for a test of the internal class `NumberInputKeys` with no render, and `src/main.ts` does not export it
import { NumberInputKeys } from '../src/number/number_input_keys.ts'

test.each([
  { locale: 'en-US', key: '.' },
  { locale: 'de-DE', key: ',' },
])('a whole number format in $locale refuses the decimal mark "$key"', ({ locale, key }) => {
  const keys = new NumberInputKeys({ maximumFractionDigits: 0 }, locale, undefined)

  expect(keys.allows(key)).toBe(false)
})

test.each([
  { locale: 'en-US', key: '.' },
  { locale: 'de-DE', key: ',' },
])('a format with fraction digits in $locale allows the decimal mark "$key"', ({ locale, key }) => {
  const keys = new NumberInputKeys({ maximumFractionDigits: 2 }, locale, undefined)

  expect(keys.allows(key)).toBe(true)
})

test('a format with no options allows the decimal mark "."', () => {
  const keys = new NumberInputKeys(undefined, 'en-US', undefined)

  expect(keys.allows('.')).toBe(true)
})

test.each([0, 5])('min %d refuses "-"', (min) => {
  const keys = new NumberInputKeys(undefined, 'en-US', min)

  expect(keys.allows('-')).toBe(false)
})

test.each([undefined, -10])('min %s allows "-"', (min) => {
  const keys = new NumberInputKeys(undefined, 'en-US', min)

  expect(keys.allows('-')).toBe(true)
})

test('a whole number format with min 0 allows the numeral "7"', () => {
  const keys = new NumberInputKeys({ maximumFractionDigits: 0 }, 'en-US', 0)

  expect(keys.allows('7')).toBe(true)
})
