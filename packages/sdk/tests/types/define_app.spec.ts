/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import {
  defineApp,
  type App,
  type AppDefinition,
  type NavigationEntry,
  type ResourceMap,
  type ViewEntry,
} from '../../src/main.ts'

test.group('Types | defineApp', () => {
  test('give the App of foundation', ({ expectTypeOf }) => {
    const define = () =>
      defineApp({
        title: 'Acme admin',
        resources: { invoices: () => import('../fixtures/resources/invoices.ts') },
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
      })

    expectTypeOf(define).returns.toEqualTypeOf<App>()
  })

  test('accept a lazy import of a resource module as a resource', ({ expectTypeOf }) => {
    const resources = { invoices: () => import('../fixtures/resources/invoices.ts') }

    expectTypeOf(resources).toExtend<ResourceMap>()
  })

  test('refuse a resource that is not a lazy import of a resource module', ({ expectTypeOf }) => {
    expectTypeOf({ invoices: '#backlit/invoices' }).not.toExtend<ResourceMap>()
    expectTypeOf({
      invoices: () => import('../fixtures/resources/no_default.ts'),
    }).not.toExtend<ResourceMap>()
  })

  test('type the resource of home and of each entry from the keys of resources', ({
    expectTypeOf,
  }) => {
    type Resources = {
      invoices: () => Promise<typeof import('../fixtures/resources/invoices.ts')>
      customers: () => Promise<typeof import('../fixtures/resources/customers.ts')>
    }

    expectTypeOf<AppDefinition<Resources>['home']['resource']>().toEqualTypeOf<
      'invoices' | 'customers'
    >()
    expectTypeOf<NavigationEntry<Resources>['to']['resource']>().toEqualTypeOf<
      'invoices' | 'customers'
    >()
  })

  test('refuse a resource of home that the resources map does not have', () => {
    const define = () =>
      defineApp({
        title: 'Acme admin',
        resources: { invoices: () => import('../fixtures/resources/invoices.ts') },
        // @ts-expect-error -- the map has no resource "invoicse"
        home: { resource: 'invoicse', view: 'index' },
        navigation: [],
      })

    void define
  })

  test('refuse a resource of a navigation entry that the resources map does not have', () => {
    const define = () =>
      defineApp({
        title: 'Acme admin',
        resources: { invoices: () => import('../fixtures/resources/invoices.ts') },
        home: { resource: 'invoices', view: 'index' },
        // @ts-expect-error -- the map has no resource "payments"
        navigation: [{ label: 'Payments', to: { resource: 'payments', view: 'index' } }],
      })

    void define
  })

  test('take the view of home and of each entry as a string', ({ expectTypeOf }) => {
    type Resources = {
      invoices: () => Promise<typeof import('../fixtures/resources/invoices.ts')>
    }

    expectTypeOf<ViewEntry<Resources>['view']>().toEqualTypeOf<string>()
    expectTypeOf<NavigationEntry<Resources>['to']['view']>().toEqualTypeOf<string>()
  })

  test('refuse args in home and in each entry', () => {
    const define = () =>
      defineApp({
        title: 'Acme admin',
        resources: { invoices: () => import('../fixtures/resources/invoices.ts') },
        // @ts-expect-error -- home points only to a view with no params
        home: { resource: 'invoices', view: 'show', args: ['7'] },
        navigation: [],
      })

    void define
  })
})
