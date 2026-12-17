/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { streamOf, success } from './helpers/calls.ts'
import { isStream } from '../src/main.ts'

test.group('isStream', () => {
  test('return true for a stream of responses', ({ assert }) => {
    assert.isTrue(isStream(streamOf(success())))
  })

  test('return false for a single response', ({ assert }) => {
    assert.isFalse(isStream(success()))
  })
})
