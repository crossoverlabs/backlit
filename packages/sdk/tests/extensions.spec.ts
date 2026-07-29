/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { Field, FieldBase, Fields } from '@backlit/contract'

import { FIELD_NAME, TO_NODE } from '../src/symbols.ts'
import type { FieldBuilder, Nodeable } from '../src/types.ts'
import { table } from '../src/builders/table.ts'
import { fields, FieldsFactory } from '../src/builders/fields/main.ts'
import { E_MISSING_FIELD_REMAPPER } from '../src/errors.ts'
import { fieldsRemappers, registerRemapper } from '../src/fields_remapper.ts'

/**
 * A stand-in for a host-added field kind. In a real host this arrives through
 * `declare module '@backlit/contract'`; here it stays local so it does not widen
 * the SDK's own `Field` (which would, by design, break `fieldsRemappers`). The
 * end-to-end `declare module` path is proven in the host fixture.
 */
type AvatarField = FieldBase & { kind: 'avatar'; url: string }

/**
 * A hand-rolled column whose emitted node carries an unknown kind — enough to
 * exercise the runtime dispatch without touching the type-level union. It
 * carries its name under the same symbol a real field builder does, since that
 * is what a host adding a kind has to satisfy.
 */
function unknownColumn(kind: string, key: string): FieldBuilder<string> {
  return {
    [FIELD_NAME]: key,
    [TO_NODE]: () => ({ kind, key, label: key }) as unknown as Field,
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
          .setColumns([unknownColumn('avatar', 'pic')])
          .withData([{ pic: 'x' }])
          [TO_NODE](),
      E_MISSING_FIELD_REMAPPER,
      /field kind "avatar".*field "pic"/
    )
  })
})

test.group('Extensions | registerRemapper', (group) => {
  const originalDate = fieldsRemappers.date

  group.each.teardown(() => {
    delete (fieldsRemappers as Record<string, unknown>).avatar
    fieldsRemappers.date = originalDate
  })

  test('coerce a registered custom kind through the default remapper', ({ assert }) => {
    registerRemapper('avatar' as Field['kind'], (value: unknown) => String(value).toUpperCase())

    const node = table()
      .setColumns([unknownColumn('avatar', 'pic')])
      .withData([{ pic: 'me.png' }])
      [TO_NODE]()

    assert.deepEqual(node.data, [{ pic: 'ME.PNG' }])
  })

  test('override a built-in kind globally for every block', ({ assert }) => {
    // The adapter quirk a remapper fixes belongs to the data source, not one
    // block — so a global override must be allowed for built-ins too.
    registerRemapper('date', () => 'FIXED')

    const node = table()
      .setColumns([fields.date('joined')])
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
      [TO_NODE]: () => ({ kind: 'avatar', key: name, label: name }) as unknown as Field,
    }))

    const builder = (fields as unknown as { avatar(name: string): Nodeable<Field> }).avatar('photo')

    assert.equal((builder[TO_NODE]() as { kind: string; key: string }).key, 'photo')
  })
})
