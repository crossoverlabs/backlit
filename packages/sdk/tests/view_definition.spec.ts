/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { blockOfKind } from './helpers.ts'
import { table } from '../src/builders/table.ts'
import { defineResource } from '../src/resource.ts'
import { fields } from '../src/builders/fields/main.ts'
import { ViewDefinition } from '../src/view_definition.ts'

test.group('Resource views', () => {
  test('register a view on the resource and return it', ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', () =>
      table()
        .setColumns([fields.number('id')])
        .withData([])
    )

    assert.instanceOf(list, ViewDefinition)
    assert.equal(list.resource, 'users')
    assert.equal(list.id, 'list')
    assert.equal(users.getView('list'), list)
  })

  test('getView returns undefined for an unknown view', ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])

    assert.isUndefined(users.getView('missing'))
  })

  test('resolve produces a view node wrapping the content block', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', () =>
      table()
        .setColumns([fields.number('id')])
        .withData([{ id: '7' }])
        .onDefect(() => {})
    )

    const node = await list.resolve({})

    assert.equal(node.kind, 'view')
    assert.equal(node.id, 'list')
    assert.lengthOf(node.slots.content, 1)
    assert.deepEqual(blockOfKind(node.slots.content[0], 'table').data, [{ id: 7 }])
  })

  test('await an async resolver before emitting', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', async () => {
      const data = await Promise.resolve([{ id: '1' }])
      return table()
        .setColumns([fields.number('id')])
        .withData(data)
        .onDefect(() => {})
    })

    const node = await list.resolve({})

    assert.deepEqual(blockOfKind(node.slots.content[0], 'table').data, [{ id: 1 }])
  })

  test('throw on a duplicate view id', ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    users.view('list', () => table().setColumns([]).withData([]))

    assert.throws(
      () => users.view('list', () => table().setColumns([]).withData([])),
      'Duplicate view "list" defined on resource "users".'
    )
  })

  test('the view definition carries its identity in the type', ({ expectTypeOf }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', () => table().setColumns([]).withData([]))

    expectTypeOf(list).toEqualTypeOf<ViewDefinition<'users', 'list'>>()
  })
})
