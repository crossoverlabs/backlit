/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { ImageField } from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../../src/symbols.ts'
import { fields, type ImageFieldBuilder } from '../../src/builders/fields/main.ts'

/** Collects the defects a value build reports, in place of the value. */
function collect() {
  const defects: string[] = []
  const report = (message: string) => {
    defects.push(message)
    return undefined
  }
  return { defects, report }
}

test.group('Field | image | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .image('avatarUrl', { label: 'Avatar', displayVariant: 'avatar', alt: 'Profile photo' })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'image',
      name: 'avatarUrl',
      label: 'Avatar',
      displayVariant: 'avatar',
      alt: 'Profile photo',
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.image('thumbnailUrl')[TO_NODE](), {
      kind: 'image',
      name: 'thumbnailUrl',
      label: '',
    })
  })
})

// The wire value is the URL, read for its shape ([[0202]]).
test.group('Field | image | value', () => {
  test('give the URL of a string, and of an object with a url or a src', ({ assert }) => {
    const image = fields.image('photo')
    const { defects, report } = collect()
    const node = image[TO_NODE]()

    assert.equal(
      image[VALUE_FOR]({ photo: 'https://cdn.test/a.png' }, node, report),
      'https://cdn.test/a.png'
    )
    assert.equal(
      image[VALUE_FOR]({ photo: { url: 'https://cdn.test/b.png' } }, node, report),
      'https://cdn.test/b.png'
    )
    assert.equal(
      image[VALUE_FOR]({ photo: { src: 'https://cdn.test/c.png' } }, node, report),
      'https://cdn.test/c.png'
    )
    assert.isNull(image[VALUE_FOR]({ photo: null }, node, report))
    assert.deepEqual(defects, [])
  })

  test('carry a per-record alternative text beside the URL', ({ assert }) => {
    const avatar = fields
      .image('avatarUrl', { displayVariant: 'avatar' })
      .configure((row: { avatarUrl: string; name: string }) => ({ alt: row.name }))
    const { report } = collect()

    assert.deepEqual(
      avatar[VALUE_FOR](
        { avatarUrl: 'https://cdn.test/ada.png', name: 'Ada' },
        avatar[TO_NODE](),
        report
      ),
      { value: 'https://cdn.test/ada.png', alt: 'Ada' }
    )
  })

  test('give the input role the plain URL', ({ assert }) => {
    const avatar = fields
      .image('avatarUrl')
      .configure((row: { avatarUrl: string; name: string }) => ({ alt: row.name }))
    const { report } = collect()

    const value = avatar[VALUE_FOR](
      { avatarUrl: 'https://cdn.test/ada.png', name: 'Ada' },
      avatar[TO_NODE](),
      report,
      { role: 'input' }
    )

    assert.equal(value, 'https://cdn.test/ada.png')
  })

  test('report a value that is not an image', ({ assert }) => {
    const image = fields.image('photo')
    const { defects, report } = collect()

    assert.isUndefined(image[VALUE_FOR]({ photo: 42 } as never, image[TO_NODE](), report))
    assert.isUndefined(
      image[VALUE_FOR]({ photo: { path: 'a.png' } } as never, image[TO_NODE](), report)
    )
    assert.deepEqual(defects, [
      'expected an image URL, got number',
      'expected an image URL, got object',
    ])
  })
})

test.group('Field | image | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.image('photo')).toEqualTypeOf<ImageFieldBuilder<'photo'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.image('photo')[TO_NODE]()).toExtend<ImageField>()
  })

  test('reject a display variant outside the allowed union', () => {
    // @ts-expect-error 'banner' is not an image display variant
    fields.image('photo', { displayVariant: 'banner' })
  })
})

test.group('Field | image | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.image('photo', { label: 'Photo', displayVariant: 'avatar' })

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })
})
