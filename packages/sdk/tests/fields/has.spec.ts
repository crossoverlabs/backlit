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

import { TO_NODE } from '../../src/symbols.ts'
import { linkTo } from '../../src/builders/link_target.ts'
import { defineResource } from '../../src/resource.ts'
import { fields, type HasFieldBuilder } from '../../src/builders/fields/main.ts'

/** The resource whose records point back, and the view a link leads into. */
const POSTS = defineResource('posts', [fields.text('title')])
const POST_DETAIL = POSTS.view('detail', { params: ['id'] }, () => [])

/** A has declaration: direction and display, nothing else. */
const POSTS_HAS = { of: () => POSTS, displayKey: 'title' as const }

/** The link as authored, and as it travels on the node. */
const POST_LINK = linkTo(() => POST_DETAIL)
const POST_LINK_NODE = {
  kind: 'link' as const,
  resource: 'posts',
  view: 'detail',
  argsKeys: ['id'],
}

test.group('Field | has | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .has('posts', { ...POSTS_HAS, displayHint: POST_LINK, inputHint: POST_LINK })
      .useLabel('Posts')
      .useCardinality('many')
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'has',
      name: 'posts',
      label: 'Posts',
      displayKey: 'title',
      displayHint: POST_LINK_NODE,
      inputHint: POST_LINK_NODE,
      cardinality: 'many',
    })
  })

  test('carry only direction and display with the required arguments', ({ assert }) => {
    assert.deepEqual(fields.has('posts', POSTS_HAS)[TO_NODE](), {
      kind: 'has',
      name: 'posts',
      label: '',
      displayKey: 'title',
    })
  })

  test('omit the cardinality and the hints when never set', ({ assert }) => {
    const node = fields.has('posts', POSTS_HAS)[TO_NODE]()
    assert.notProperty(node, 'cardinality')
    assert.notProperty(node, 'displayHint')
    assert.notProperty(node, 'inputHint')
  })
})

test.group('Field | has | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.has('posts', POSTS_HAS)).toEqualTypeOf<HasFieldBuilder<'posts'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.has('posts', POSTS_HAS)[TO_NODE]()).toExtend<HasField>()
  })

  test('reject a cardinality outside the allowed union', () => {
    // @ts-expect-error 'several' is not a Cardinality
    fields.has('posts', POSTS_HAS).useCardinality('several')
  })
})

test.group('Field | has | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields
      .has('posts', { ...POSTS_HAS, displayHint: POST_LINK })
      .useLabel('Posts')
      .useCardinality('many')

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('let the clone carry its own hints', ({ assert }) => {
    const source = fields.has('posts', POSTS_HAS)
    const clone = source.clone().useDisplayHint(POST_LINK).useInputHint(POST_LINK)

    // The clone gained links; the source it was copied from did not.
    assert.notProperty(source[TO_NODE](), 'displayHint')
    assert.notProperty(source[TO_NODE](), 'inputHint')
    assert.deepEqual(clone[TO_NODE]().displayHint, POST_LINK_NODE)
    assert.deepEqual(clone[TO_NODE]().inputHint, POST_LINK_NODE)
  })
})
