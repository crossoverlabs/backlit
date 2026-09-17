/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { describe, expect, test } from 'vitest'

import { buttonVariantFor, menuItemVariantFor } from '../src/action_intent.ts'

describe('buttonVariantFor', () => {
  test('draws the four cells of the intent table', () => {
    expect(buttonVariantFor({})).toBe('outline')
    expect(buttonVariantFor({ intent: 'neutral' })).toBe('outline')
    expect(buttonVariantFor({ primary: true })).toBe('default')
    expect(buttonVariantFor({ intent: 'neutral', primary: true })).toBe('default')
    expect(buttonVariantFor({ intent: 'destructive' })).toBe('destructive-outline')
    expect(buttonVariantFor({ intent: 'destructive', primary: true })).toBe('destructive')
  })

  test('reads an explicit false the same as an absent flag', () => {
    expect(buttonVariantFor({ primary: false })).toBe('outline')
    expect(buttonVariantFor({ intent: 'destructive', primary: false })).toBe('destructive-outline')
  })
})

describe('menuItemVariantFor', () => {
  test('takes the colour from the intent and ignores the weight', () => {
    expect(menuItemVariantFor({})).toBe('default')
    expect(menuItemVariantFor({ intent: 'neutral' })).toBe('default')
    expect(menuItemVariantFor({ primary: true })).toBe('default')
    expect(menuItemVariantFor({ intent: 'destructive' })).toBe('destructive')
    expect(menuItemVariantFor({ intent: 'destructive', primary: true })).toBe('destructive')
  })
})
