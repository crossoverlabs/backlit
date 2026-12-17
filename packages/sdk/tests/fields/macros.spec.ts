/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { collectDefects } from '../helpers/defects.ts'
import { RatingFieldBuilder } from '../helpers/rating_field_builder.ts'
import { fields, FieldsFactory } from '../../src/main.ts'
import { NODE_FOR, VALUE_FOR } from '../../src/symbols.ts'

test.group('Field | macros', () => {
  test('register a custom field kind with a factory macro', ({ assert, cleanup }) => {
    FieldsFactory.macro('rating', function (name, options) {
      return new RatingFieldBuilder(name, options)
    })
    cleanup(() => {
      Reflect.deleteProperty(FieldsFactory.prototype, 'rating')
    })
    const { report, reasons } = collectDefects()

    const stars = fields.rating('stars', { label: 'Stars' })
    const node = stars[NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, {
      kind: 'rating',
      name: 'stars',
      label: 'Stars',
      role: 'summary',
      variant: 'stars',
    })
    assert.equal(stars[VALUE_FOR]({ stars: 4 }, node, report), 4)
    assert.deepEqual(reasons, [])
  })
})
