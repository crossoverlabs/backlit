/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { Field, FieldBase, Fields, ManifestExtension, TextField } from '@backlit/contract'

import { defineApp } from '../src/app.ts'
import { table } from '../src/builders/table.ts'
import { captureConsoleWarn, viewContext } from './helpers.ts'
import { FormBuilder } from '../src/builders/form.ts'
import { RequestContext } from '../src/request_context.ts'
import { FIELD_NAME, RESOLVE, TO_NODE, VALUE_FOR } from '../src/symbols.ts'
import { ExtensionManager } from '../src/extension_manager.ts'
import { E_MISSING_FIELD_REMAPPER, E_UNKNOWN_FIELD_REMAPPER_ROLE } from '../src/errors.ts'
import { fields, FieldsFactory } from '../src/builders/fields/main.ts'
import { FieldRemappers, remappers } from '../src/field_remappers/main.ts'
import type {
  Middleware,
  AreaDefinition,
  BacklitExtension,
  FieldBuilderContract,
  FieldRemapper,
  FieldRemapperFallbackRole,
  FieldRemapperMap,
  Nodeable,
  ReportDefect,
} from '../src/types.ts'

interface SummaryRoleVariants {
  text: 'excerpt' | 'html_excerpt'
  number: never
}

declare module '@backlit/contract' {
  interface FieldRoleRegistry {
    summary: SummaryRoleVariants
  }
}

/**
 * A stand-in for a host-added field kind. In a real host this arrives through
 * `declare module '@backlit/contract'`; here it stays local so it does not widen
 * the SDK's own `Field` (which would, by design, change `FieldRemapperMap`). The
 * end-to-end `declare module` path is proven in the host fixture.
 */
type AvatarField = FieldBase & { kind: 'avatar'; url: string }

/**
 * A hand-rolled column whose emitted node carries an unknown kind — enough to
 * exercise the runtime dispatch without touching the type-level union. It
 * carries its name and value production under the same symbols a real field
 * builder does, since that is what a host adding a kind has to satisfy; its
 * `VALUE_FOR` converts through the registry, the way a scalar kind's does.
 */
function unknownColumn(kind: string, name: string): FieldBuilderContract<string> {
  return {
    [FIELD_NAME]: name,
    [TO_NODE]: () => ({ kind, name, label: name }) as unknown as Field,
    [VALUE_FOR]: (record: Record<string, unknown>, node: Field, report: ReportDefect) =>
      remappers.remapField(node, record, record[node.name], 'display', 'display', report),
  } as FieldBuilderContract<string>
}

const ctx = viewContext({ resource: 'orders', name: 'list', params: [] })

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

test.group('Extensions | missing remapping guard', () => {
  test('throw a branded E_MISSING_FIELD_REMAPPER with context', ({ assert }) => {
    assert.throws(
      () =>
        table([{ pic: 'x' }])
          .setFields([unknownColumn('avatar', 'pic')])
          [TO_NODE](ctx),
      E_MISSING_FIELD_REMAPPER,
      /field kind "avatar".*field "pic"/
    )
  })
})

test.group('Extensions | FieldRemappers roles', () => {
  test('carry extension role variants through field configuration', ({ assert }) => {
    const description = fields.text('description', { summaryVariant: 'excerpt' })
    const htmlDescription = description.configure({ summaryVariant: 'html_excerpt' })

    assert.equal(description[TO_NODE]().summaryVariant, 'excerpt')
    assert.equal(htmlDescription[TO_NODE]().summaryVariant, 'html_excerpt')
  })

  test('type a remapper for one supported role and field kind', ({ expectTypeOf }) => {
    const remap: FieldRemapper<'summary', 'text'> = (value) => value

    expectTypeOf(remap).parameter(0).toEqualTypeOf<unknown>()
    expectTypeOf(remap).parameter(1).toEqualTypeOf<TextField>()
    expectTypeOf(remap).parameter(2).toEqualTypeOf<Record<string, unknown>>()
    expectTypeOf(remap).parameter(3).toEqualTypeOf<FieldRemappers>()

    // @ts-expect-error The summary role does not support boolean fields.
    expectTypeOf<FieldRemapper<'summary', 'boolean'>>().toBeFunction()
  })

  test('register and dispatch through a complete role map', ({ assert }) => {
    const registry = new FieldRemappers()
    const field = {
      kind: 'text',
      name: 'description',
      label: 'Description',
      summaryVariant: 'excerpt',
    } satisfies TextField

    registry.registerRole('summary', {
      text: (value, _field, record) => `${record.prefix}${String(value).slice(0, 7)}`,
      number: (value) => value,
    })

    assert.equal(
      registry.remapField(
        field,
        { description: 'Backlit SDK', prefix: 'About: ' },
        'Backlit SDK',
        'summary',
        'display',
        () => undefined
      ),
      'About: Backlit'
    )
  })

  test('hand a replaced group remapper the record and the parent registry', ({ assert }) => {
    const registry = new FieldRemappers()
    const group = fields.group('details', [fields.text('name')])[TO_NODE](ctx)

    registry.registerRemappers('display', {
      group: (value, _field, record, parent) => ({
        recordName: record.name,
        value,
        sameParent: parent === registry,
      }),
    })

    const report: ReportDefect = () => undefined
    assert.deepEqual(
      registry.remapField(group, { name: 'raw' }, undefined, 'display', 'display', report),
      { recordName: 'raw', value: undefined, sameParent: true }
    )
  })

  test('convert through a registered role, falling back per field', ({ assert }) => {
    const registry = new FieldRemappers()
    const description = fields.text('description')[TO_NODE]()
    const total = fields.number('total')[TO_NODE]()

    registry.registerRole('summary', {
      text: (value) => `SUMMARY:${value}`,
      number: () => 'SUMMARY_NUMBER',
    })

    const record = { description: 'hello', total: '42' }
    const report: ReportDefect = () => undefined

    // The block selects the role per field ([[0131]]); the registry only
    // converts with whichever role it is handed.
    assert.equal(
      registry.remapField(description, record, 'hello', 'summary', 'display', report),
      'SUMMARY:hello'
    )
    assert.equal(registry.remapField(total, record, '42', 'display', 'display', report), 42)
  })

  test('use a table field role selection during remapping', ({ assert }) => {
    remappers.registerRole('summary', {
      text: (value) => `SUMMARY:${value}`,
      number: (value) => value,
    })

    const node = table([{ description: 'hello', total: '42' }])
      .setFields([fields.text('description'), fields.number('total')])
      .setRoles({ description: 'summary' })
      [TO_NODE](ctx)

    assert.deepEqual(node.roles, { description: 'summary' })
    assert.deepEqual(node.data, [{ description: 'SUMMARY:hello', total: 42 }])
  })

  test('accept only roles supported by each selected field kind', () => {
    table([])
      .setFields([fields.text('description')])
      .setRoles({ description: 'summary' })

    const booleanTable = table([]).setFields([fields.boolean('published')])

    // @ts-expect-error The summary role does not support boolean fields.
    booleanTable.setRoles({ published: 'summary' })
  })

  test('use a form field role selection during initial remapping', async ({ assert }) => {
    remappers.registerRole('summary', {
      text: (value) => `SUMMARY:${value}`,
      number: (value) => value,
    })

    const formBuilder = new FormBuilder<{ description: string }>('articles', 'update')
    formBuilder
      .withInitialData({ description: 'hello' })
      .setContent([
        formBuilder.fields(fields.text('description')).setRoles({ description: 'summary' }),
      ])

    const node = await formBuilder[RESOLVE](
      new RequestContext({ kind: 'view', resource: 'articles', name: 'edit' })
    )

    assert.deepEqual(node.initial, { description: 'SUMMARY:hello' })
    assert.deepEqual((node.slots.content[0] as { roles?: Record<string, string> }).roles, {
      description: 'summary',
    })
  })

  test('replace the complete map when a role is registered again', ({ assert }) => {
    const registry = new FieldRemappers()
    const field = { kind: 'text', name: 'name', label: 'Name' } satisfies TextField

    registry.registerRole('summary', {
      text: () => 'FIRST',
      number: (value) => value,
    })
    registry.registerRole('summary', {
      text: () => 'SECOND',
      number: (value) => value,
    })

    assert.equal(
      registry.remapField(field, { name: 'raw' }, 'raw', 'summary', 'display', () => undefined),
      'SECOND'
    )
  })

  test('require every supported field kind when registering a role', () => {
    const registry = new FieldRemappers()

    // @ts-expect-error The summary role also supports number fields.
    registry.registerRole('summary', { text: (value) => value })
  })

  test('reject unsupported field kinds when registering a role', () => {
    const registry = new FieldRemappers()

    registry.registerRole('summary', {
      text: (value) => value,
      number: (value) => value,
      // @ts-expect-error The summary role does not support boolean fields.
      boolean: (value) => value,
    })
  })

  test('merge selected remappers into an existing role', ({ assert }) => {
    const registry = new FieldRemappers()
    const text = { kind: 'text', name: 'name', label: 'Name' } satisfies TextField
    const number = fields.number('total')[TO_NODE]()

    registry.registerRole('summary', {
      text: () => 'ORIGINAL',
      number: () => 10,
    })
    registry.registerRemappers('summary', { text: () => 'OVERRIDE' })

    assert.equal(
      registry.remapField(text, { name: 'raw' }, 'raw', 'summary', 'display', () => undefined),
      'OVERRIDE'
    )
    assert.equal(
      registry.remapField(number, { total: 'raw' }, 'raw', 'summary', 'display', () => undefined),
      10
    )
  })

  test('reject unsupported field kinds in a partial registration', () => {
    const registry = new FieldRemappers()

    registry.registerRole('summary', {
      text: (value) => value,
      number: (value) => value,
    })
    registry.registerRemappers('summary', {
      // @ts-expect-error The summary role does not support boolean fields.
      boolean: (value) => value,
    })
  })

  test('refuse selected remappers before the role is registered', ({ assert }) => {
    const registry = new FieldRemappers()

    assert.throws(
      () => registry.registerRemappers('summary', { text: (value) => value }),
      E_UNKNOWN_FIELD_REMAPPER_ROLE,
      /summary/
    )
  })

  test('report a missing main remapper and use the fallback role', ({ assert }) => {
    const registry = new FieldRemappers()
    const field = fields.boolean('active')[TO_NODE]()
    const reasons: string[] = []

    registry.registerRole('summary', {
      text: (value) => value,
      number: (value) => value,
    })

    const result = registry.remapField(
      field,
      { active: 'true' },
      'true',
      'summary',
      'display',
      (reason) => {
        reasons.push(reason)
        return undefined
      }
    )

    assert.isTrue(result)
    assert.lengthOf(reasons, 1)
    assert.match(reasons[0]!, /summary.*display/)
  })

  test('accept only display or input as the fallback role', ({ expectTypeOf }) => {
    expectTypeOf<FieldRemapperFallbackRole>().toEqualTypeOf<'display' | 'input'>()
  })

  test('remap a registered custom kind through the display role', ({ assert }) => {
    remappers.registerRemappers('display', {
      avatar: (value: unknown, _field: unknown, record: Record<string, unknown>) =>
        `${record.base}/${String(value).toUpperCase()}`,
    } as unknown as Partial<FieldRemapperMap<'display'>>)

    const node = table([{ base: 'cdn', pic: 'me.png' }])
      .setFields([unknownColumn('avatar', 'pic')])
      [TO_NODE](ctx)

    assert.deepEqual(node.data, [{ pic: 'cdn/ME.PNG' }])
  })

  test('override a built-in kind on a registry', ({ assert }) => {
    const registry = new FieldRemappers()
    registry.registerRemappers('display', { date: () => 'FIXED' })

    const result = registry.remapField(
      fields.date('joined')[TO_NODE](),
      { joined: 0 },
      0,
      'display',
      'display',
      () => undefined
    )

    assert.equal(result, 'FIXED')
  })

  test('use registered role remappers inside groups', ({ assert }) => {
    const registry = new FieldRemappers()
    const group = fields.group('details', [fields.text('name')])[TO_NODE](ctx)

    registry.registerRemappers('display', { text: () => 'DISPLAY' })
    registry.registerRemappers('input', { text: () => 'INPUT' })

    assert.deepEqual(
      registry.remapField(group, { name: 'raw' }, undefined, 'display', 'display', () => undefined),
      { name: 'DISPLAY' }
    )
    assert.deepEqual(
      registry.remapField(
        group,
        { details: { name: 'raw' } },
        { name: 'raw' },
        'input',
        'input',
        () => undefined
      ),
      { name: 'INPUT' }
    )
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

    assert.equal((builder[TO_NODE](ctx) as unknown as { kind: string; name: string }).name, 'photo')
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
      areas: { main: { label: 'Main', resources: {}, navigation: [] } },
    })

    assert.deepEqual(ran, ['calendar', 'charts'])
    assert.deepEqual(app.toManifest().extensions, [
      { name: 'calendar', version: '1.0.0' },
      { name: 'charts', version: '1.0.0' },
    ])
  })

  test('report no extensions when the app installs none', ({ assert }) => {
    const app = defineApp({ areas: { main: { label: 'Main', resources: {}, navigation: [] } } })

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
          label: 'Main',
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
      areas: { main: { label: 'Main', resources: {}, navigation: [] } },
    })
    const second = defineApp({
      extensions: [calendar, charts],
      areas: { main: { label: 'Main', resources: {}, navigation: [] } },
    })

    assert.deepEqual(first.toManifest().extensions, [{ name: 'calendar' }])
    assert.deepEqual(second.toManifest().extensions, [{ name: 'calendar' }, { name: 'charts' }])
  })

  test('what an extension returns is what the manifest carries', ({ expectTypeOf }) => {
    const manager = new ExtensionManager()
    expectTypeOf(manager.list()).toEqualTypeOf<ManifestExtension[]>()
  })
})

test.group('Extensions | the parts they contribute', () => {
  const sessions: AreaDefinition = {
    label: 'Sessions',
    icon: 'key',
    resources: { sessions: async () => ({ default: {} }) },
    navigation: [{ label: 'Active sessions', resource: 'sessions', view: 'list' }],
  }

  test('run the extension middleware before the app middleware', async ({ assert }) => {
    const order: string[] = []
    const recordAs =
      (name: string): Middleware =>
      async (_, next) => {
        order.push(name)
        return next()
      }

    const app = defineApp({
      extensions: [
        () => ({ name: 'auth', middleware: [async () => ({ default: recordAs('auth') })] }),
      ],
      middleware: [async () => ({ default: recordAs('app') })],
      areas: { main: { label: 'Main', resources: {}, navigation: [] } },
    })

    await app.renderView('ghosts', 'list')

    assert.deepEqual(order, ['auth', 'app'])
  })

  test('add the extension areas after the app areas', ({ assert }) => {
    const app = defineApp({
      extensions: [() => ({ name: 'auth', areas: { sessions } })],
      areas: { main: { label: 'Main', resources: {}, navigation: [] } },
    })

    assert.deepEqual(app.toManifest().areas, {
      main: { label: 'Main', resources: [], navigation: [] },
      sessions: {
        label: 'Sessions',
        icon: 'key',
        resources: ['sessions'],
        navigation: [{ label: 'Active sessions', resource: 'sessions', view: 'list' }],
      },
    })
    assert.deepEqual(Object.keys(app.toManifest().areas), ['main', 'sessions'])
    assert.deepEqual(app.resourceNames(), ['sessions'])
  })

  test('report only the name and the version of an extension', ({ assert }) => {
    const app = defineApp({
      extensions: [
        () => ({
          name: 'auth',
          version: '1.0.0',
          middleware: [async () => ({ default: async (_, next) => next() })],
          areas: { sessions },
        }),
      ],
      areas: { main: { label: 'Main', resources: {}, navigation: [] } },
    })

    assert.deepEqual(app.toManifest().extensions, [{ name: 'auth', version: '1.0.0' }])
  })

  test('refuse an extension area with the name of another area', ({ assert }) => {
    assert.throws(
      () =>
        defineApp({
          extensions: [() => ({ name: 'auth', areas: { main: sessions } })],
          areas: { main: { label: 'Main', resources: {}, navigation: [] } },
        }),
      'Area "main" is registered twice. An extension area must not use the name of another area.'
    )
  })

  test('refuse an extension resource that an app area registered', ({ assert }) => {
    assert.throws(
      () =>
        defineApp({
          extensions: [() => ({ name: 'auth', areas: { sessions } })],
          areas: {
            main: {
              label: 'Main',
              resources: { sessions: async () => ({ default: {} }) },
              navigation: [],
            },
          },
        }),
      'Resource "sessions" is registered in both the "main" and "sessions" areas. Resource names must be unique across areas.'
    )
  })
})
