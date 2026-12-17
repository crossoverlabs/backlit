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
  test('default to the posts.index view over the Backlit protocol', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.instanceOf(ctx, Context)
    assert.equal(ctx.protocol, 'backlit')
    assert.equal(ctx.kind, 'view')
    assert.equal(ctx.resource, 'posts')
    assert.equal(ctx.name, 'index')
    assert.deepEqual(ctx.args, [])
  })

  test('default to a private call with no signed-in user', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.isFalse(ctx.isPublic)
    assert.isUndefined(ctx.user)
  })

  test('use the default HTTP request and leave stdio undefined', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.instanceOf(ctx.http, HttpData)
    assert.equal(ctx.http?.method, 'GET')
    assert.equal(ctx.http?.url.href, 'https://example.com/')
    assert.isUndefined(ctx.stdio)
  })

  test('create independent instances on each call', ({ assert }) => {
    const factory = new ContextFactory()

    const first = factory.create()
    const second = factory.create()

    assert.notStrictEqual(second, first)
    assert.notStrictEqual(second.http, first.http)
  })
})

test.group('ContextFactory | merge', () => {
  test('override the defaults with the supplied values', ({ assert }) => {
    const ctx = new ContextFactory()
      .merge({ protocol: 'mcp', kind: 'action', resource: 'invoices', name: 'delete', args: ['7'] })
      .create()

    assert.equal(ctx.protocol, 'mcp')
    assert.equal(ctx.kind, 'action')
    assert.equal(ctx.resource, 'invoices')
    assert.equal(ctx.name, 'delete')
    assert.deepEqual(ctx.args, ['7'])
  })

  test('set user and isPublic from the overrides', ({ assert }) => {
    const ctx = new ContextFactory().merge({ isPublic: true, user: { id: 1 } }).create()

    assert.isTrue(ctx.isPublic)
    assert.deepEqual(ctx.user, { id: 1 })
  })

  test('use the supplied HTTP request', ({ assert }) => {
    const http = new HttpDataFactory().merge({ method: 'POST' }).create()

    const ctx = new ContextFactory().merge({ http }).create()

    assert.strictEqual(ctx.http, http)
  })

  test('omit the default HTTP request when stdio is supplied', ({ assert }) => {
    const stdio = {}

    const ctx = new ContextFactory().merge({ stdio }).create()

    assert.strictEqual(ctx.stdio, stdio)
    assert.isUndefined(ctx.http)
  })

  test('replace only the keys supplied in the latest merge', ({ assert }) => {
    const ctx = new ContextFactory()
      .merge({ resource: 'invoices', name: 'show' })
      .merge({ name: 'edit' })
      .create()

    assert.equal(ctx.resource, 'invoices')
    assert.equal(ctx.name, 'edit')
  })
})
