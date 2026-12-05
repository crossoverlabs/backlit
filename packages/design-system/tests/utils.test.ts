import { expect, test } from 'vitest'
import { cn } from '../src/main.ts'
import { getVariantClasses } from '../src/lib/get_variant_classes.ts'

test('cn joins classes and keeps the last of two conflicting utilities', () => {
  expect(cn('px-2 text-sm', false, 'px-4')).toBe('text-sm px-4')
})

test('getVariantClasses names the part and each variant value', () => {
  expect(getVariantClasses('cn-button', { variant: 'outline', size: 'sm' })).toBe(
    'cn-button cn-button-variant-outline cn-button-size-sm'
  )
})
