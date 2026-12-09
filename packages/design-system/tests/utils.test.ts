import { expect, test } from 'vitest'
import { getVariantClasses } from '../src/lib/get_variant_classes.ts'

test('getVariantClasses names the part and each variant value', () => {
  expect(getVariantClasses('cn-button', { variant: 'outline', size: 'sm' })).toBe(
    'cn-button cn-button-variant-outline cn-button-size-sm'
  )
})
