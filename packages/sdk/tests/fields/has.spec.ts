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
import { EMIT_CONTEXT, valueFor } from '../helpers.ts'
import { fields, type HasFieldBuilder } from '../../src/builders/fields/main.ts'

/** The resource whose records point back, and the view a link leads into. */
const POSTS = defineResource('posts', [fields.text('id'), fields.text('title')])
const POST_DETAIL = POSTS.view('detail', ['id'], () => [])

/** A has declaration: direction and display, nothing else. */
const POSTS_HAS = { of: () => POSTS, display: 'title' as const }

/** The display field's node, as the has nests it: the target's own field. */
const TITLE_NODE = { kind: 'text' as const, name: 'title', label: '' }

test.group('Field | has | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .has('posts', POSTS_HAS.of, {
        label: 'Posts',
        display: 'title',
        cardinality: 'many',
      })
      [TO_NODE](EMIT_CONTEXT)

    assert.deepEqual(node, {
      kind: 'has',
      name: 'posts',
      label: 'Posts',
      display: TITLE_NODE,
      cardinality: 'many',
    })
  })

  test('carry direction and display with the required arguments', ({ assert }) => {
    assert.deepEqual(
      fields.has('posts', POSTS_HAS.of, { display: 'title' })[TO_NODE](EMIT_CONTEXT),
      {
        kind: 'has',
        name: 'posts',
        label: '',
        display: TITLE_NODE,
      }
    )
  })

  test('omit the cardinality when never set', ({ assert }) => {
    const node = fields.has('posts', POSTS_HAS.of, { display: 'title' })[TO_NODE](EMIT_CONTEXT)
    assert.notProperty(node, 'cardinality')
  })

  test('nest a configured display field as given', ({ assert }) => {
    const node = fields
      .has('posts', POSTS_HAS.of, {
        display: POSTS.get('title').configure({
          displayVariant: linkTo(
            () => POST_DETAIL,
            (post) => [post.id]
          ),
        }),
      })
      [TO_NODE](EMIT_CONTEXT)

    assert.deepEqual(node.display, {
      ...TITLE_NODE,
      displayVariant: { kind: 'link', resource: 'posts', view: 'detail' },
    })
  })
})

test.group('Field | has | value', () => {
  test('delegate every related record to the display field', ({ assert }) => {
    const posts = fields.has('posts', POSTS_HAS.of, { display: 'title' })
    const node = posts[TO_NODE](EMIT_CONTEXT)

    const { result, reason } = valueFor(
      posts,
      { posts: [{ title: 'One' }, { title: 'Two' }] },
      node
    )
    assert.deepEqual(result, ['One', 'Two'])
    assert.isUndefined(reason)
  })

  test('complete a link on the display field itself', ({ assert }) => {
    const posts = fields.has('posts', POSTS_HAS.of, {
      display: POSTS.get('title').configure({
        displayVariant: linkTo(
          () => POST_DETAIL,
          (post) => [post.id]
        ),
      }),
    })
    const node = posts[TO_NODE](EMIT_CONTEXT)

    const { result } = valueFor(posts, { posts: [{ id: '9', title: 'One' }] }, node)
    assert.deepEqual(result, [{ value: 'One', args: ['9'] }])
  })

  test('keep null as no relation', ({ assert }) => {
    const posts = fields.has('posts', POSTS_HAS.of, { display: 'title' })
    const node = posts[TO_NODE](EMIT_CONTEXT)

    const { result, reason } = valueFor(posts, { posts: null }, node)
    assert.isNull(result)
    assert.isUndefined(reason)
  })

  test('report a value that is not an array of records', ({ assert }) => {
    const posts = fields.has('posts', POSTS_HAS.of, { display: 'title' })
    const node = posts[TO_NODE](EMIT_CONTEXT)

    const { result, reason } = valueFor(posts, { posts: 'One' }, node)
    assert.isUndefined(result)
    assert.equal(reason, 'expected an array of related records, got string')
  })
})

test.group('Field | has | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.has('posts', POSTS_HAS.of, { display: 'title' })).toExtend<
      HasFieldBuilder<'posts', { id: string; title: string }>
    >()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(
      fields.has('posts', POSTS_HAS.of, { display: 'title' })[TO_NODE](EMIT_CONTEXT)
    ).toExtend<HasField>()
  })

  test('reject a cardinality outside the allowed union', () => {
    // @ts-expect-error 'several' is not a Cardinality
    fields.has('posts', POSTS_HAS.of, { display: 'title', cardinality: 'several' })
  })

  test('reject a display name the target resource never declared', () => {
    // @ts-expect-error 'name' is not a field of POSTS
    fields.has('posts', POSTS_HAS.of, { display: 'name' })
  })
})

test.group('Field | has | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.has('posts', POSTS_HAS.of, {
      label: 'Posts',
      display: 'title',
      cardinality: 'many',
    })

    assert.deepEqual(source.clone()[TO_NODE](EMIT_CONTEXT), source[TO_NODE](EMIT_CONTEXT))
  })

  test('let the clone carry its own label', ({ assert }) => {
    const source = fields.has('posts', POSTS_HAS.of, { display: 'title' })
    const clone = source.configure({ label: 'Articles' })

    assert.equal(source[TO_NODE](EMIT_CONTEXT).label, '')
    assert.equal(clone[TO_NODE](EMIT_CONTEXT).label, 'Articles')
  })
})
