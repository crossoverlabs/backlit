/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { HasField } from '@backlit/contract'

import { ORG_TARGET } from '../helpers.ts'
import { TO_NODE } from '../../src/symbols.ts'
import { fields, type HasFieldBuilder } from '../../src/builders/fields/main.ts'

const POSTS_TARGET = { resource: 'posts', displayKey: 'title', linkIdentifier: 'id' }

test.group('Field | has | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .has('posts', POSTS_TARGET)
      .useLabel('Posts')
      .useCardinality('many')
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'has',
      key: 'posts',
      label: 'Posts',
      target: POSTS_TARGET,
      cardinality: 'many',
    })
  })

  test('carry the target with only the required arguments', ({ assert }) => {
    assert.deepEqual(fields.has('posts', POSTS_TARGET)[TO_NODE](), {
      kind: 'has',
      key: 'posts',
      label: '',
      target: POSTS_TARGET,
    })
  })

  test('omit the cardinality when it was never set', ({ assert }) => {
    assert.notProperty(fields.has('posts', POSTS_TARGET)[TO_NODE](), 'cardinality')
  })
})

test.group('Field | has | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.has('posts', POSTS_TARGET)).toEqualTypeOf<HasFieldBuilder<'posts'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.has('posts', POSTS_TARGET)[TO_NODE]()).toExtend<HasField>()
  })

  test('reject a cardinality outside the allowed union', () => {
    // @ts-expect-error 'several' is not a Cardinality
    fields.has('posts', POSTS_TARGET).useCardinality('several')
  })

  test('carry no selection keys, unlike a ref target', ({ expectTypeOf }) => {
    const target = fields.has('posts', ORG_TARGET)[TO_NODE]().target
    expectTypeOf(target).not.toHaveProperty('selectionKey')
  })
})

test.group('Field | has | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.has('posts', POSTS_TARGET).useLabel('Posts').useCardinality('many')

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('give the clone its own relation target', ({ assert }) => {
    const source = fields.has('posts', {
      resource: 'posts',
      displayKey: 'title',
      linkIdentifier: 'id',
    })
    const clone = source.clone()

    clone[TO_NODE]().target.displayKey = 'slug'

    assert.equal(source[TO_NODE]().target.displayKey, 'title')
    assert.equal(clone[TO_NODE]().target.displayKey, 'slug')
  })
})
