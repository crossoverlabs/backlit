/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { successResponse } from './fixtures/responses.ts'
import { isStream } from '../src/main.ts'

test.group('isStream', () => {
  test('return true for a stream of responses', ({ assert }) => {
    async function* responses() {
      yield { ...successResponse }
    }

    assert.isTrue(isStream(responses()))
  })

  test('return false for a single response', ({ assert }) => {
    assert.isFalse(isStream({ ...successResponse }))
  })
})
