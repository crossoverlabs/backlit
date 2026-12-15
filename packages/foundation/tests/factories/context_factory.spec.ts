/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ContextFactory, HttpDataFactory } from '../../src/factories/main.ts'
import { Context, HttpData } from '../../src/main.ts'

test.group('ContextFactory | defaults', () => {
  test('make the context of the view posts.index over the Backlit protocol', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.instanceOf(ctx, Context)
    assert.equal(ctx.protocol, 'backlit')
    assert.equal(ctx.kind, 'view')
    assert.equal(ctx.resource, 'posts')
    assert.equal(ctx.name, 'index')
    assert.deepEqual(ctx.args, [])
  })

  test('make a context that is not public, with no user', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.isFalse(ctx.isPublic)
    assert.isUndefined(ctx.user)
  })

  test('give ctx.http with the defaults of HttpDataFactory, and no stdio', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.instanceOf(ctx.http, HttpData)
    assert.equal(ctx.http?.method, 'GET')
    assert.equal(ctx.http?.url.href, 'https://example.com/')
    assert.isUndefined(ctx.stdio)
  })

  test('make new objects on each create', ({ assert }) => {
    const factory = new ContextFactory()

    const first = factory.create()
    const second = factory.create()

    assert.notStrictEqual(second, first)
    assert.notStrictEqual(second.http, first.http)
  })
})

test.group('ContextFactory | merge', () => {
  test('give the merged values in place of the defaults', ({ assert }) => {
    const ctx = new ContextFactory()
      .merge({ protocol: 'mcp', kind: 'action', resource: 'invoices', name: 'delete', args: ['7'] })
      .create()

    assert.equal(ctx.protocol, 'mcp')
    assert.equal(ctx.kind, 'action')
    assert.equal(ctx.resource, 'invoices')
    assert.equal(ctx.name, 'delete')
    assert.deepEqual(ctx.args, ['7'])
  })

  test('give the merged user and isPublic', ({ assert }) => {
    const ctx = new ContextFactory().merge({ isPublic: true, user: { id: 1 } }).create()

    assert.isTrue(ctx.isPublic)
    assert.deepEqual(ctx.user, { id: 1 })
  })

  test('give the merged http in place of the default', ({ assert }) => {
    const http = new HttpDataFactory().merge({ method: 'POST' }).create()

    const ctx = new ContextFactory().merge({ http }).create()

    assert.strictEqual(ctx.http, http)
  })

  test('give no default http when the test merges stdio', ({ assert }) => {
    const stdio = {}

    const ctx = new ContextFactory().merge({ stdio }).create()

    assert.strictEqual(ctx.stdio, stdio)
    assert.isUndefined(ctx.http)
  })

  test('keep the keys of an earlier merge, and replace the same keys', ({ assert }) => {
    const ctx = new ContextFactory()
      .merge({ resource: 'invoices', name: 'show' })
      .merge({ name: 'edit' })
      .create()

    assert.equal(ctx.resource, 'invoices')
    assert.equal(ctx.name, 'edit')
  })
})
