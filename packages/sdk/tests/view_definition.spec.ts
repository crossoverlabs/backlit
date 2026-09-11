/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { table } from '../src/builders/table.ts'
import { defineResource } from '../src/resource.ts'
import { defineFilters } from '../src/filter_bar.ts'
import { fields } from '../src/builders/fields/main.ts'
import { filters } from '../src/builders/filters/factory.ts'
import { ViewDefinition } from '../src/view_definition.ts'
import { nodeOfKind, viewContext, zoneContext } from './helpers.ts'

test.group('Resource views', () => {
  test('register a view on the resource and return it', ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', () => table([]).setFields([fields.number('id')]))

    assert.instanceOf(list, ViewDefinition)
    assert.equal(list.resource, 'users')
    assert.equal(list.name, 'list')
    assert.equal(users.getView('list'), list)
  })

  test('getView returns undefined for an unknown view', ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])

    assert.isUndefined(users.getView('missing'))
  })

  test('resolve produces a view node wrapping the content block', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', () =>
      table([{ id: '7' }])
        .setFields([fields.number('id')])
        .onDefect(() => {})
    )

    const response = await list.resolve(viewContext(list))

    if (response.kind !== 'success') {
      throw new Error(`Expected a success response, got "${response.kind}"`)
    }

    const node = response.node

    assert.equal(node.name, 'list')
    assert.lengthOf(node.slots.content, 1)
    assert.deepEqual(nodeOfKind(node.slots.content[0], 'table').data, [{ id: 7 }])
  })

  test('carry the title and description the resolver set on the builder', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', (_, view) => {
      view.setTitle('Users').setDescription('Everyone with an account.')

      return table([]).setFields([fields.number('id')])
    })

    const response = await list.resolve(viewContext(list))

    if (response.kind !== 'success') {
      throw new Error(`Expected a success response, got "${response.kind}"`)
    }

    const node = response.node

    assert.equal(node.title, 'Users')
    assert.equal(node.description, 'Everyone with an account.')
  })

  test('omit the title and description when the resolver sets neither', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', () => table([]).setFields([fields.number('id')]))

    const response = await list.resolve(viewContext(list))

    if (response.kind !== 'success') {
      throw new Error(`Expected a success response, got "${response.kind}"`)
    }

    const node = response.node

    assert.notProperty(node, 'title')
    assert.notProperty(node, 'description')
  })

  test('await an async resolver before emitting', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', async () => {
      const data = await Promise.resolve([{ id: '1' }])
      return table(data)
        .setFields([fields.number('id')])
        .onDefect(() => {})
    })

    const response = await list.resolve(viewContext(list))

    if (response.kind !== 'success') {
      throw new Error(`Expected a success response, got "${response.kind}"`)
    }

    const node = response.node

    assert.deepEqual(nodeOfKind(node.slots.content[0], 'table').data, [{ id: 1 }])
  })

  test('return the redirect response the resolver returned', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const customers = defineResource('customers', [])
    const customerDetail = customers.view('detail', ['id'], () => [])
    const detail = users.view('detail', (ctx) => ctx.redirectTo(customerDetail, [42]))

    assert.deepEqual(await detail.resolve(viewContext(detail)), {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'customers', view: 'detail', args: ['42'] },
    })
  })

  test('return the error response the resolver returned', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const detail = users.view('detail', (ctx) => ctx.error(403, 'E_FORBIDDEN'))

    assert.deepEqual(await detail.resolve(viewContext(detail)), {
      kind: 'error',
      status: 403,
      code: 'E_FORBIDDEN',
    })
  })

  test('return the view resolver redirect for a zone partial', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', () => [])
    const legacy = users.view('legacy', (ctx) => ctx.redirectTo(list))

    assert.deepEqual(await legacy.resolveZone(zoneContext(legacy), 'stats'), {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'users', view: 'list' },
    })
  })

  test('throw on a duplicate view id', ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    users.view('list', () => table([]).setFields([]))

    assert.throws(
      () => users.view('list', () => table([]).setFields([])),
      'Duplicate view "list" defined on resource "users".'
    )
  })

  test('the view definition carries its identity in the type', ({ expectTypeOf }) => {
    const users = defineResource('users', [fields.number('id')])
    const list = users.view('list', () => table([]).setFields([]))

    expectTypeOf(list).toEqualTypeOf<ViewDefinition<'users', 'list'>>()
  })

  test('expose the registered atoms, and undefined for none', ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    const atoms = { filters: defineFilters([filters.text('search')]) }
    const list = users.view('list', atoms, () => table([]).setFields([]))
    const bare = users.view('bare', () => table([]).setFields([]))

    assert.strictEqual(list.atoms, atoms)
    assert.isUndefined(bare.atoms)
  })
})
