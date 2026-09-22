/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { Manifest } from '@backlit/contract'

import { defineApp } from '../src/app.ts'
import { table } from '../src/builders/table.ts'
import { defineResource } from '../src/resource.ts'
import type { ResourceLoader } from '../src/types.ts'
import { fields } from '../src/builders/fields/main.ts'

// A stub loader — this step only registers loaders; nothing imports them yet.
const loader: ResourceLoader = async () => ({ default: {} })

test.group('App', () => {
  test('produce a manifest with preferences and areas', ({ assert }) => {
    const app = defineApp({
      preferences: { title: 'Admin', logo: '/logo.svg' },
      areas: {
        main: {
          label: 'Main',
          resources: { users: loader },
          navigation: [{ label: 'Users', resource: 'users', view: 'list' }],
        },
      },
    })

    assert.deepEqual(app.toManifest(), {
      preferences: { title: 'Admin', logo: '/logo.svg' },
      areas: {
        main: {
          label: 'Main',
          resources: ['users'],
          navigation: [{ label: 'Users', resource: 'users', view: 'list' }],
        },
      },
      extensions: [],
    })
  })

  test('carry every area, each with its own resources and menu', ({ assert }) => {
    const app = defineApp({
      areas: {
        main: {
          label: 'Main',
          resources: { users: loader },
          navigation: [{ label: 'Users', resource: 'users', view: 'list' }],
        },
        // An area with an icon carries it, and an area without one has no key.
        settings: {
          label: 'Settings',
          icon: 'gear',
          resources: { taxRegions: loader },
          navigation: [{ label: 'Tax regions', resource: 'taxRegions', view: 'list' }],
        },
      },
    })

    assert.deepEqual(app.toManifest().areas, {
      main: {
        label: 'Main',
        resources: ['users'],
        navigation: [{ label: 'Users', resource: 'users', view: 'list' }],
      },
      settings: {
        label: 'Settings',
        icon: 'gear',
        resources: ['taxRegions'],
        navigation: [{ label: 'Tax regions', resource: 'taxRegions', view: 'list' }],
      },
    })
  })

  test('list a resource in its area even when no menu names it', ({ assert }) => {
    const app = defineApp({
      areas: {
        settings: {
          label: 'Settings',
          resources: { taxRegions: loader, apiKeys: loader },
          navigation: [],
        },
      },
    })

    // Membership is total: registering a resource into an area is what puts it
    // there, not appearing in that area's menu.
    assert.deepEqual(app.toManifest().areas.settings, {
      label: 'Settings',
      resources: ['taxRegions', 'apiKeys'],
      navigation: [],
    })
  })

  test('default preferences to an empty object', ({ assert }) => {
    const app = defineApp({
      areas: { main: { label: 'Main', resources: { users: loader }, navigation: [] } },
    })

    assert.deepEqual(app.toManifest().preferences, {})
  })

  test('throw when a navigation entry points at an unregistered resource', ({ assert }) => {
    assert.throws(
      () =>
        defineApp({
          areas: {
            main: {
              label: 'Main',
              resources: { users: loader },
              navigation: [{ label: 'Ghosts', resource: 'ghosts' as 'users', view: 'list' }],
            },
          },
        }),
      'Navigation entry "Ghosts" points at resource "ghosts", which is not registered on the app.'
    )
  })

  test('carry a group of entries in its place between the entries', ({ assert }) => {
    const app = defineApp({
      areas: {
        main: {
          label: 'Main',
          resources: { users: loader, senderSettings: loader, teamSettings: loader },
          navigation: [
            { label: 'Users', resource: 'users', view: 'list', icon: 'users' },
            {
              label: 'Settings',
              items: [
                { label: 'Sender', resource: 'senderSettings', view: 'edit', icon: 'paper-plane' },
                { label: 'Team', resource: 'teamSettings', view: 'edit' },
              ],
            },
          ],
        },
      },
    })

    assert.deepEqual(app.toManifest().areas.main, {
      label: 'Main',
      resources: ['users', 'senderSettings', 'teamSettings'],
      navigation: [
        { label: 'Users', resource: 'users', view: 'list', icon: 'users' },
        {
          label: 'Settings',
          items: [
            { label: 'Sender', resource: 'senderSettings', view: 'edit', icon: 'paper-plane' },
            { label: 'Team', resource: 'teamSettings', view: 'edit' },
          ],
        },
      ],
    })
  })

  test('throw when an entry of a group points at an unregistered resource', ({ assert }) => {
    assert.throws(
      () =>
        defineApp({
          areas: {
            main: {
              label: 'Main',
              resources: { users: loader },
              navigation: [
                {
                  label: 'Settings',
                  items: [{ label: 'Ghosts', resource: 'ghosts' as 'users', view: 'list' }],
                },
              ],
            },
          },
        }),
      'Navigation entry "Ghosts" points at resource "ghosts", which is not registered on the app.'
    )
  })

  test('throw when one resource name is registered in two areas', ({ assert }) => {
    assert.throws(
      () =>
        defineApp({
          areas: {
            main: { label: 'Main', resources: { users: loader }, navigation: [] },
            settings: { label: 'Settings', resources: { users: loader }, navigation: [] },
          },
        }),
      'Resource "users" is registered in both the "main" and "settings" areas. Resource names must be unique across areas.'
    )
  })

  test("navigation resource is constrained to its own area's keys", ({ expectTypeOf }) => {
    // Never invoked — a compile-time check only, so the runtime guard never runs.
    const check = () =>
      defineApp({
        areas: {
          main: {
            label: 'Main',
            resources: { users: loader, posts: loader },
            navigation: [
              { label: 'Users', resource: 'users', view: 'list' },
              // @ts-expect-error 'ghosts' is not a registered resource
              { label: 'Ghosts', resource: 'ghosts', view: 'list' },
              {
                label: 'More',
                items: [
                  { label: 'Posts', resource: 'posts', view: 'list' },
                  // @ts-expect-error 'ghosts' is not a registered resource, in a group also
                  { label: 'Ghosts', resource: 'ghosts', view: 'list' },
                ],
              },
            ],
          },
          settings: {
            label: 'Settings',
            resources: { taxRegions: loader },
            navigation: [
              // @ts-expect-error 'users' belongs to the main area, not settings
              { label: 'Users', resource: 'users', view: 'list' },
            ],
          },
        },
      })

    expectTypeOf(check).toBeFunction()
  })

  test('manifest is assignable to the contract type', ({ expectTypeOf }) => {
    const app = defineApp({
      areas: { main: { label: 'Main', resources: { users: loader }, navigation: [] } },
    })

    expectTypeOf(app.toManifest()).toExtend<Manifest>()
  })

  test('load a registered resource, typed exactly as registered', async ({
    assert,
    expectTypeOf,
  }) => {
    const users = defineResource('users', [fields.number('id')])
    users.view('list').use(() => table([]).setFields([fields.number('id')]))
    const taxRegions = defineResource('taxRegions', [fields.text('code')])

    const app = defineApp({
      areas: {
        main: {
          label: 'Main',
          resources: { users: async () => ({ default: users }) },
          navigation: [],
        },
        settings: {
          label: 'Settings',
          resources: { taxRegions: async () => ({ default: taxRegions }) },
          navigation: [],
        },
      },
    })

    const loaded = await app.loadResource('users')
    const loadedTaxRegions = await app.loadResource('taxRegions')

    // Precision survives the flattening: a resource is typed as registered, and
    // which area registered it makes no difference to the lookup.
    expectTypeOf(loaded).toEqualTypeOf<typeof users>()
    expectTypeOf(loadedTaxRegions).toEqualTypeOf<typeof taxRegions>()
    assert.strictEqual(loaded, users)
    assert.equal(loaded.getView('list')?.name, 'list')
  })

  test('do not import a resource until it is loaded', async ({ assert }) => {
    let imported = false
    const app = defineApp({
      areas: {
        main: {
          label: 'Main',
          resources: {
            users: async () => {
              imported = true
              return { default: defineResource('users', []) }
            },
          },
          navigation: [],
        },
      },
    })

    assert.isFalse(imported)
    await app.loadResource('users')
    assert.isTrue(imported)
  })

  test('reject when loading an unregistered resource', async ({ assert }) => {
    const app = defineApp({
      areas: {
        main: {
          label: 'Main',
          resources: { users: async () => ({ default: defineResource('users', []) }) },
          navigation: [],
        },
      },
    })

    await assert.rejects(
      () => app.loadResource('ghosts' as 'users'),
      'Resource "ghosts" is not registered on the app.'
    )
  })

  test('reject a loaded resource with a definition that has no callback', async ({ assert }) => {
    const users = defineResource('users', [fields.number('id')])
    users.view('list').use(() => table([]).setFields([]))
    users.view('edit', ['id'])
    const app = defineApp({
      areas: {
        main: {
          label: 'Main',
          resources: { users: async () => ({ default: users }) },
          navigation: [],
        },
      },
    })

    await assert.rejects(
      () => app.loadResource('users'),
      'The view "edit" on resource "users" has no callback. Call use() on it.'
    )
  })
})
