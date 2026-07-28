/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { fields } from '../src/builders/fields/main.ts'
import type {
  BooleanFieldBuilder,
  NumberFieldBuilder,
  TextFieldBuilder,
} from '../src/builders/fields/main.ts'
import type {
  ExtractFieldNames,
  ExtractResourceLoader,
  ExtractResourceNames,
  PickFieldBuilders,
} from '../src/types.ts'

type UsersLoader = () => Promise<{ default: { resource: 'users' } }>
type OrdersLoader = () => Promise<{ default: { resource: 'orders' } }>
type ReportsLoader = () => Promise<{ default: { resource: 'reports' } }>

type Areas = {
  storefront: { users: UsersLoader; orders: OrdersLoader }
  analytics: { reports: ReportsLoader }
}

const usersFields = [fields.number('id'), fields.text('email'), fields.boolean('verified')] as const

type UsersFields = typeof usersFields

test.group('ExtractResourceNames', () => {
  test('union every name across the areas', ({ expectTypeOf }) => {
    expectTypeOf<ExtractResourceNames<Areas>>().toEqualTypeOf<'users' | 'orders' | 'reports'>()
  })

  test('drop the area, since a request addresses a name alone', ({ expectTypeOf }) => {
    expectTypeOf<ExtractResourceNames<Areas>>().not.toEqualTypeOf<'storefront' | 'analytics'>()
  })

  test('return never when an area registers nothing', ({ expectTypeOf }) => {
    expectTypeOf<ExtractResourceNames<{ storefront: {} }>>().toEqualTypeOf<never>()
  })

  test('keep a name registered in more than one area to a single member', ({ expectTypeOf }) => {
    type Duplicated = {
      storefront: { users: UsersLoader }
      analytics: { users: UsersLoader }
    }

    expectTypeOf<ExtractResourceNames<Duplicated>>().toEqualTypeOf<'users'>()
  })
})

test.group('ExtractResourceLoader', () => {
  test('find the loader in the area that registered it', ({ expectTypeOf }) => {
    expectTypeOf<ExtractResourceLoader<Areas, 'users'>>().toEqualTypeOf<UsersLoader>()
  })

  test('find a loader registered in a later area', ({ expectTypeOf }) => {
    expectTypeOf<ExtractResourceLoader<Areas, 'reports'>>().toEqualTypeOf<ReportsLoader>()
  })

  test('return the exact loader rather than widening to ResourceLoader', ({ expectTypeOf }) => {
    expectTypeOf<ExtractResourceLoader<Areas, 'orders'>>().not.toEqualTypeOf<UsersLoader>()
    expectTypeOf<
      Awaited<ReturnType<ExtractResourceLoader<Areas, 'orders'>>>['default']
    >().toEqualTypeOf<{ resource: 'orders' }>()
  })

  test('union the loaders when two areas register the same name', ({ expectTypeOf }) => {
    type Duplicated = {
      storefront: { users: UsersLoader }
      analytics: { users: OrdersLoader }
    }

    expectTypeOf<ExtractResourceLoader<Duplicated, 'users'>>().toEqualTypeOf<
      UsersLoader | OrdersLoader
    >()
  })
})

test.group('ExtractFieldNames', () => {
  test('union the names of the given builders', ({ expectTypeOf }) => {
    expectTypeOf<ExtractFieldNames<UsersFields>>().toEqualTypeOf<'id' | 'email' | 'verified'>()
  })

  test('return never for an empty tuple', ({ expectTypeOf }) => {
    expectTypeOf<ExtractFieldNames<[]>>().toEqualTypeOf<never>()
  })
})

test.group('PickFieldBuilders', () => {
  test('return the builders in the order the names were given', ({ expectTypeOf }) => {
    expectTypeOf<PickFieldBuilders<UsersFields, ['email', 'id']>>().toEqualTypeOf<
      [TextFieldBuilder<'email'>, NumberFieldBuilder<'id'>]
    >()
  })

  test('follow the names rather than the declaration order', ({ expectTypeOf }) => {
    expectTypeOf<PickFieldBuilders<UsersFields, ['verified', 'email', 'id']>>().toEqualTypeOf<
      [BooleanFieldBuilder<'verified'>, TextFieldBuilder<'email'>, NumberFieldBuilder<'id'>]
    >()
  })

  test('return an empty tuple when no name is given', ({ expectTypeOf }) => {
    expectTypeOf<PickFieldBuilders<UsersFields, []>>().toEqualTypeOf<[]>()
  })

  test('repeat a builder when its name is given twice', ({ expectTypeOf }) => {
    expectTypeOf<PickFieldBuilders<UsersFields, ['id', 'id']>>().toEqualTypeOf<
      [NumberFieldBuilder<'id'>, NumberFieldBuilder<'id'>]
    >()
  })

  test('return never in the slot of a name no builder carries', ({ expectTypeOf }) => {
    expectTypeOf<PickFieldBuilders<UsersFields, ['missing']>>().toEqualTypeOf<[never]>()
  })
})
