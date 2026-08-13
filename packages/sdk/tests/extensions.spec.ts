/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { Field, FieldBase, Fields, ManifestExtension } from '@backlit/contract'

import { defineApp } from '../src/app.ts'
import { table } from '../src/builders/table.ts'
import { captureConsoleWarn } from './helpers.ts'
import { FIELD_NAME, TO_NODE } from '../src/symbols.ts'
import { ExtensionManager } from '../src/extension_manager.ts'
import { E_MISSING_FIELD_REMAPPER } from '../src/errors.ts'
import { fields, FieldsFactory } from '../src/builders/fields/main.ts'
import { defaultRemapper, registerRemapper } from '../src/fields_remapper.ts'
import type { BacklitExtension, FieldBuilderContract, Nodeable } from '../src/types.ts'

/**
 * A stand-in for a host-added field kind. In a real host this arrives through
 * `declare module '@backlit/contract'`; here it stays local so it does not widen
 * the SDK's own `Field` (which would, by design, break `defaultRemapper`). The
 * end-to-end `declare module` path is proven in the host fixture.
 */
type AvatarField = FieldBase & { kind: 'avatar'; url: string }

/**
 * A hand-rolled column whose emitted node carries an unknown kind — enough to
 * exercise the runtime dispatch without touching the type-level union. It
 * carries its name under the same symbol a real field builder does, since that
 * is what a host adding a kind has to satisfy.
 */
function unknownColumn(kind: string, name: string): FieldBuilderContract<string> {
  return {
    [FIELD_NAME]: name,
    [TO_NODE]: () => ({ kind, name, label: name }) as unknown as Field,
  }
}

test.group('Extensions | augmentation flows into Field', () => {
  test('a kind added to the Fields registry appears in the computed Field', ({ expectTypeOf }) => {
    // `Field` is `Fields[keyof Fields]`, a lazily-resolved indexed access — so a
    // member added to the registry (here by intersection, in a host by module
    // augmentation) is reflected in the union and its discriminant.
    type ExtendedFields = Fields & { avatar: AvatarField }
    type ExtendedField = ExtendedFields[keyof ExtendedFields]

    expectTypeOf<Extract<ExtendedField, { kind: 'avatar' }>>().toEqualTypeOf<AvatarField>()
    expectTypeOf<'avatar'>().toExtend<ExtendedField['kind']>()
  })
})

test.group('Extensions | missing coercion guard', () => {
  test('throw a branded E_MISSING_FIELD_REMAPPER with context', ({ assert }) => {
    assert.throws(
      () =>
        table()
          .setFields([unknownColumn('avatar', 'pic')])
          .withData([{ pic: 'x' }])
          [TO_NODE](),
      E_MISSING_FIELD_REMAPPER,
      /field kind "avatar".*field "pic"/
    )
  })
})

test.group('Extensions | registerRemapper', (group) => {
  const originalDate = defaultRemapper.date

  group.each.teardown(() => {
    delete (defaultRemapper as Record<string, unknown>).avatar
    defaultRemapper.date = originalDate
  })

  test('coerce a registered custom kind through the default remapper', ({ assert }) => {
    registerRemapper('avatar' as Field['kind'], (value: unknown) => String(value).toUpperCase())

    const node = table()
      .setFields([unknownColumn('avatar', 'pic')])
      .withData([{ pic: 'me.png' }])
      [TO_NODE]()

    assert.deepEqual(node.data, [{ pic: 'ME.PNG' }])
  })

  test('override a built-in kind globally for every block', ({ assert }) => {
    // The adapter quirk a remapper fixes belongs to the data source, not one
    // block — so a global override must be allowed for built-ins too.
    registerRemapper('date', () => 'FIXED')

    const node = table()
      .setFields([fields.date('joined')])
      .withData([{ joined: 0 }])
      [TO_NODE]()

    assert.deepEqual(node.data, [{ joined: 'FIXED' }])
  })
})

test.group('Extensions | macroable factory', (group) => {
  group.each.teardown(() => {
    delete (FieldsFactory.prototype as unknown as Record<string, unknown>).avatar
  })

  test('a macro adds a field builder to the factory instances', ({ assert }) => {
    // The typed path augments `FieldsFactory` via `declare module '@backlit/sdk'`
    // first; the SDK's own tests import the class by path, so this smoke test
    // casts past the `keyof` guard. The typed path is covered in the host fixture.
    const factory = FieldsFactory as unknown as {
      macro(name: string, value: (name: string) => Nodeable<Field>): void
    }
    factory.macro('avatar', (name) => ({
      [TO_NODE]: () => ({ kind: 'avatar', name, label: name }) as unknown as Field,
    }))

    const builder = (fields as unknown as { avatar(name: string): Nodeable<Field> }).avatar('photo')

    assert.equal((builder[TO_NODE]() as unknown as { kind: string; name: string }).name, 'photo')
  })
})

test.group('Extensions | the manager runs them', () => {
  test('run an extension and report how it identifies itself', ({ assert }) => {
    const manager = new ExtensionManager()
    manager.install(() => ({ name: 'calendar', version: '1.0.0' }))

    assert.deepEqual(manager.list(), [{ name: 'calendar', version: '1.0.0' }])
  })

  test('run the same extension once, however many times it is listed', ({ assert }) => {
    let runs = 0
    const calendar: BacklitExtension = () => {
      runs++
      return { name: 'calendar' }
    }

    const manager = new ExtensionManager()
    manager.install(calendar)
    manager.install(calendar)

    assert.equal(runs, 1)
    assert.deepEqual(manager.list(), [{ name: 'calendar' }])
  })

  test('run both extensions sharing a name, and say so', ({ assert }) => {
    // The name is how the client recognises an extension, not a claim on
    // anything — so neither is refused, and the app is told the client will see
    // one where there are two.
    const manager = new ExtensionManager()

    const warnings = captureConsoleWarn(() => {
      manager.install(() => ({ name: 'calendar', version: '1.0.0' }))
      manager.install(() => ({ name: 'calendar', version: '2.0.0' }))
    })

    assert.lengthOf(manager.list(), 2)
    assert.lengthOf(warnings, 1)
    assert.match(warnings[0]!, /two different extensions call themselves "calendar"/)
  })

  test('keep the order they were installed in', ({ assert }) => {
    const manager = new ExtensionManager()
    manager.install(() => ({ name: 'calendar' }))
    manager.install(() => ({ name: 'charts' }))

    assert.deepEqual(
      manager.list().map((extension) => extension.name),
      ['calendar', 'charts']
    )
  })
})

test.group('Extensions | the app installs them', () => {
  test('run every extension the app was given and carry them on the manifest', ({ assert }) => {
    const ran: string[] = []
    const extension = (name: string): BacklitExtension => {
      return () => {
        ran.push(name)
        return { name, version: '1.0.0' }
      }
    }

    const app = defineApp({
      extensions: [extension('calendar'), extension('charts')],
      areas: { main: { resources: {}, navigation: [] } },
    })

    assert.deepEqual(ran, ['calendar', 'charts'])
    assert.deepEqual(app.toManifest().extensions, [
      { name: 'calendar', version: '1.0.0' },
      { name: 'charts', version: '1.0.0' },
    ])
  })

  test('report no extensions when the app installs none', ({ assert }) => {
    const app = defineApp({ areas: { main: { resources: {}, navigation: [] } } })

    assert.deepEqual(app.toManifest().extensions, [])
  })

  test('run extensions before anything a resource could ask for', ({ assert }) => {
    // A resource is behind a lazy import, so nothing in it has run by the time
    // the app is built. That is what lets a resource be written against a
    // builder an extension adds.
    let installedDuringConstruction = false

    defineApp({
      extensions: [
        () => {
          installedDuringConstruction = true
          return { name: 'calendar' }
        },
      ],
      areas: {
        main: {
          resources: { orders: async () => ({ default: {} }) },
          navigation: [{ label: 'Orders', resource: 'orders', view: 'list' }],
        },
      },
    })

    assert.isTrue(installedDuringConstruction)
  })

  test('report each app only the extensions it was given', ({ assert }) => {
    const calendar: BacklitExtension = () => ({ name: 'calendar' })
    const charts: BacklitExtension = () => ({ name: 'charts' })

    const first = defineApp({
      extensions: [calendar],
      areas: { main: { resources: {}, navigation: [] } },
    })
    const second = defineApp({
      extensions: [calendar, charts],
      areas: { main: { resources: {}, navigation: [] } },
    })

    assert.deepEqual(first.toManifest().extensions, [{ name: 'calendar' }])
    assert.deepEqual(second.toManifest().extensions, [{ name: 'calendar' }, { name: 'charts' }])
  })

  test('what an extension returns is what the manifest carries', ({ expectTypeOf }) => {
    const manager = new ExtensionManager()
    expectTypeOf(manager.list()).toEqualTypeOf<ManifestExtension[]>()
  })
})
