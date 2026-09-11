/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type {
  BooleanFieldBuilder,
  NumberFieldBuilder,
  TextFieldBuilder,
} from '../src/builders/fields/main.ts'

import { TO_NODE } from '../src/symbols.ts'
import { viewContext } from './helpers.ts'
import { E_DUPLICATE_FIELD, E_UNKNOWN_FIELD } from '../src/errors.ts'
import { table } from '../src/builders/table.ts'
import { defineResource } from '../src/resource.ts'
import { fields } from '../src/builders/fields/main.ts'

function usersResource() {
  return defineResource('users', [
    fields.number('id', { format: 'integer' }),
    fields.text('email', { format: 'email' }),
    fields.text('name'),
    fields.boolean('verified'),
  ])
}

test.group('Resource', () => {
  test('expose the resource name as a literal type', ({ assert, expectTypeOf }) => {
    const users = usersResource()

    assert.equal(users.name, 'users')
    expectTypeOf(users.name).toEqualTypeOf<'users'>()
  })

  test('throw when two fields share a name', ({ assert }) => {
    assert.throws(
      () => defineResource('users', [fields.text('email'), fields.text('email')]),
      E_DUPLICATE_FIELD,
      'Duplicate field "email" defined on resource "users".'
    )
  })
})

test.group('Resource | get', () => {
  test('return one field by its name', ({ assert }) => {
    const email = usersResource().get('email')

    assert.equal(email[TO_NODE]().name, 'email')
  })

  test('infer the exact builder of the named field', ({ expectTypeOf }) => {
    expectTypeOf(usersResource().get('email')).toEqualTypeOf<TextFieldBuilder<'email'>>()
  })

  test('reject an unknown field name at the type level', ({ assert }) => {
    const users = usersResource()

    assert.throws(
      // @ts-expect-error 'nope' is not a field on the users resource
      () => users.get('nope'),
      E_UNKNOWN_FIELD,
      'Cannot pick unknown field "nope" from resource "users".'
    )
  })
})

test.group('Resource | pick', () => {
  test('return the picked builders in the requested order', ({ assert }) => {
    const picked = usersResource().pick('email', 'id')

    assert.deepEqual(
      picked.map((field) => field[TO_NODE]().name),
      ['email', 'id']
    )
  })

  test('return an empty tuple when nothing is picked', ({ assert }) => {
    assert.deepEqual(usersResource().pick(), [])
  })

  test('infer a tuple of the exact builders that were picked', ({ expectTypeOf }) => {
    const picked = usersResource().pick('id', 'email', 'verified')

    expectTypeOf(picked).toEqualTypeOf<
      [
        NumberFieldBuilder<'id', unknown, 'integer'>,
        TextFieldBuilder<'email'>,
        BooleanFieldBuilder<'verified'>,
      ]
    >()
  })

  test('reject an unknown field name at the type level', ({ assert }) => {
    const users = usersResource()

    assert.throws(
      // @ts-expect-error 'nope' is not a field on the users resource
      () => users.pick('nope'),
      E_UNKNOWN_FIELD,
      'Cannot pick unknown field "nope" from resource "users".'
    )
  })

  test('reject an unknown name mixed in with known ones', ({ assert }) => {
    const users = usersResource()

    assert.throws(
      // @ts-expect-error 'emial' is a typo, not a field on the users resource
      () => users.pick('id', 'emial'),
      E_UNKNOWN_FIELD,
      'Cannot pick unknown field "emial" from resource "users".'
    )
  })

  test('feed the picked fields into a table builder', ({ assert }) => {
    const users = usersResource()
    const ctx = viewContext({ resource: 'users', name: 'list', params: [] })
    const node = table([]).setFields(users.pick('id', 'email'))[TO_NODE](ctx)

    assert.deepEqual(
      node.fields.map((field) => field.name),
      ['id', 'email']
    )
  })
})
