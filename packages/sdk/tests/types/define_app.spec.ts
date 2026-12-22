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
  type AppConfig,
  type Context,
  type Defect,
  type DefectReporter,
  type NavigationEntry,
  type ResourceLoader,
  type ResourceLoaders,
  type ViewEntry,
} from '../../src/main.ts'

test.group('Types | defineApp', () => {
  test('return a Foundation App instance', ({ expectTypeOf }) => {
    const define = () =>
      defineApp({
        title: 'Acme admin',
        resources: { invoices: () => import('../fixtures/resources/invoices.ts') },
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
      })

    expectTypeOf(define).returns.toEqualTypeOf<App>()
  })

  test('accept a lazy import for a resource module', ({ expectTypeOf }) => {
    const resources = { invoices: () => import('../fixtures/resources/invoices.ts') }

    expectTypeOf(resources.invoices).toExtend<ResourceLoader>()
    expectTypeOf(resources).toExtend<ResourceLoaders>()
  })

  test('reject entries that do not lazily import a resource module', ({ expectTypeOf }) => {
    expectTypeOf({ invoices: '#backlit/invoices' }).not.toExtend<ResourceLoaders>()
    expectTypeOf({
      invoices: () => import('../fixtures/resources/no_default.ts'),
    }).not.toExtend<ResourceLoaders>()
  })

  test('infer valid home and navigation resource names from the resource map', ({
    expectTypeOf,
  }) => {
    type Resources = {
      invoices: () => Promise<typeof import('../fixtures/resources/invoices.ts')>
      customers: () => Promise<typeof import('../fixtures/resources/customers.ts')>
    }

    expectTypeOf<AppConfig<Resources>['home']['resource']>().toEqualTypeOf<
      'invoices' | 'customers'
    >()
    expectTypeOf<NavigationEntry<Resources>['to']['resource']>().toEqualTypeOf<
      'invoices' | 'customers'
    >()
  })

  test('reject an unregistered home resource', () => {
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

  test('reject an unregistered navigation resource', () => {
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

  test('accept string view names for home and navigation links', ({ expectTypeOf }) => {
    type Resources = {
      invoices: () => Promise<typeof import('../fixtures/resources/invoices.ts')>
    }

    expectTypeOf<ViewEntry<Resources>['view']>().toEqualTypeOf<string>()
    expectTypeOf<NavigationEntry<Resources>['to']['view']>().toEqualTypeOf<string>()
  })

  test('reject arguments in home and navigation links', () => {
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

  test('accept an optional onDefect callback in defineApp', ({ expectTypeOf }) => {
    type Resources = {
      invoices: () => Promise<typeof import('../fixtures/resources/invoices.ts')>
    }

    expectTypeOf<AppConfig<Resources>['onDefect']>().toEqualTypeOf<DefectReporter | undefined>()

    const app = defineApp({
      title: 'Acme admin',
      resources: { invoices: () => import('../fixtures/resources/invoices.ts') },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
      onDefect: (defect, ctx) => {
        expectTypeOf(defect).toEqualTypeOf<Defect>()
        expectTypeOf(ctx).toEqualTypeOf<Context>()
      },
    })

    expectTypeOf(app).toEqualTypeOf<App>()
  })

  test('reject an invalid onDefect callback in defineApp', () => {
    const define = () =>
      defineApp({
        title: 'Acme admin',
        resources: { invoices: () => import('../fixtures/resources/invoices.ts') },
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
        // @ts-expect-error -- onDefect must be a DefectReporter function
        onDefect: 'warn',
      })

    void define
  })
})
