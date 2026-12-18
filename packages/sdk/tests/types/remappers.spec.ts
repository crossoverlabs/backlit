/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BooleanField, NumberField } from '@usebacklit/protocol'

import {
  builtinRemappers,
  FieldRemappers,
  remappers,
  type FieldRemapper,
  type FieldRemapperEntry,
  type FieldRemapperMap,
  type Field,
  type FieldRole,
  type RegisteredFieldRemapperEntry,
  type ReportDefect,
} from '../../src/main.ts'

test.group('Types | remappers | remapper', () => {
  test('pass the value, typed field, record, registry and defect reporter to each remapper', ({
    expectTypeOf,
  }) => {
    expectTypeOf<FieldRemapper<'summary', 'boolean'>>().toEqualTypeOf<
      (
        value: unknown,
        field: BooleanField,
        record: Record<string, unknown>,
        fieldRegistry: FieldRemappers,
        report: ReportDefect
      ) => unknown
    >()
    expectTypeOf<FieldRemapper<'input', 'number'>>().parameter(1).toEqualTypeOf<NumberField>()
  })

  test('reject field kinds unsupported by the role', () => {
    // @ts-expect-error no role supports the kind 'rating' until an app adds it
    type Rating = FieldRemapper<'summary', 'rating'>
    // @ts-expect-error 'print' is not a role until an app adds it
    type Print = FieldRemapper<'print', 'boolean'>
  })

  test('pair each remapper with the default variant for its field kind and role', ({
    expectTypeOf,
  }) => {
    expectTypeOf<FieldRemapperEntry<'summary', 'boolean'>>().toEqualTypeOf<
      { remap: FieldRemapper<'summary', 'boolean'> } & { defaultVariant: 'check' | 'badge' }
    >()
    expectTypeOf<FieldRemapperEntry<'input', 'text'>['defaultVariant']>().toEqualTypeOf<
      'input' | 'textarea'
    >()
  })

  test('reject missing default variants and variants from other roles', () => {
    // @ts-expect-error the boolean has variants in the summary role, so it needs a default
    const noDefault: FieldRemapperEntry<'summary', 'boolean'> = { remap: () => true }
    const inputVariant: FieldRemapperEntry<'summary', 'boolean'> = {
      remap: () => true,
      // @ts-expect-error 'toggle' is an Input role variant of a boolean
      defaultVariant: 'toggle',
    }
    void noDefault
    void inputVariant
  })

  test('require a remapper for every field kind supported by the role', ({ expectTypeOf }) => {
    expectTypeOf<FieldRemapperMap<'detail'>>().toEqualTypeOf<{
      boolean: FieldRemapperEntry<'detail', 'boolean'>
      text: FieldRemapperEntry<'detail', 'text'>
      number: FieldRemapperEntry<'detail', 'number'>
    }>()
  })
})

test.group('Types | remappers | registry', () => {
  test('expose the shared registry as remappers', ({ expectTypeOf }) => {
    expectTypeOf(remappers).toEqualTypeOf<FieldRemappers>()
  })

  test('accept a complete role map', () => {
    const registry = new FieldRemappers()

    registry.registerRole('detail', {
      boolean: { remap: (value) => value === 'Y', defaultVariant: 'badge' },
      text: builtinRemappers.detail.text,
      number: builtinRemappers.detail.number,
    })
  })

  test('reject incomplete role maps', () => {
    const registry = new FieldRemappers()

    void (() => {
      // @ts-expect-error the number kind of the summary role has no entry
      registry.registerRole('summary', {
        boolean: builtinRemappers.summary.boolean,
        text: builtinRemappers.summary.text,
      })
    })
  })

  test('allow registerRemappers to update a subset of field kinds', () => {
    const registry = new FieldRemappers()

    registry.registerRemappers('summary', { boolean: builtinRemappers.summary.boolean })
  })

  test('reject unsupported field kinds in registerRemappers', () => {
    const registry = new FieldRemappers()

    void (() => {
      registry.registerRemappers('summary', {
        // @ts-expect-error no role supports the kind 'rating' until an app adds it
        rating: { remap: (value: unknown) => value, defaultVariant: 'stars' },
      })
    })
  })

  test('reject unregistered roles', () => {
    const registry = new FieldRemappers()

    void (() => {
      // @ts-expect-error 'print' is not a role until an app adds it
      registry.registerRole('print', {})
    })
  })

  test('return the registered entry or null for a role and field kind', ({ expectTypeOf }) => {
    expectTypeOf(
      remappers.get('summary', 'rating')
    ).toEqualTypeOf<RegisteredFieldRemapperEntry | null>()
    expectTypeOf<RegisteredFieldRemapperEntry['defaultVariant']>().toEqualTypeOf<
      string | undefined
    >()
    expectTypeOf<RegisteredFieldRemapperEntry['remap']>().toEqualTypeOf<
      (
        value: unknown,
        field: Field,
        record: Record<string, unknown>,
        fieldRegistry: FieldRemappers,
        report: ReportDefect
      ) => unknown
    >()
  })

  test('exclude null from the return type of getOrFail', ({ expectTypeOf }) => {
    expectTypeOf(remappers.getOrFail).toEqualTypeOf<
      (role: FieldRole, kind: string, name: string) => RegisteredFieldRemapperEntry
    >()
  })

  test('require the field name in getOrFail', ({ expectTypeOf }) => {
    expectTypeOf(remappers.getOrFail).toBeCallableWith('summary', 'rating', 'stars')
    // @ts-expect-error the message of the error names the field
    expectTypeOf(remappers.getOrFail).toBeCallableWith('summary', 'rating')
  })

  test('remap a field node of any kind', ({ expectTypeOf }) => {
    expectTypeOf(remappers.remapField).toEqualTypeOf<
      (
        field: Field,
        record: Record<string, unknown>,
        value: unknown,
        report: ReportDefect
      ) => unknown
    >()
  })
})

test.group('Types | remappers | builtinRemappers', () => {
  test('expose built-in remappers for each supported role and field kind', ({ expectTypeOf }) => {
    expectTypeOf(builtinRemappers.summary).toEqualTypeOf<
      Pick<FieldRemapperMap<'summary'>, 'boolean' | 'text' | 'number'>
    >()
    expectTypeOf(builtinRemappers.detail).toEqualTypeOf<
      Pick<FieldRemapperMap<'detail'>, 'boolean' | 'text' | 'number'>
    >()
    expectTypeOf(builtinRemappers.input).toEqualTypeOf<
      Pick<FieldRemapperMap<'input'>, 'boolean' | 'text' | 'number'>
    >()
  })

  test('check the summary number remapper type and the allowed input boolean variants', ({
    expectTypeOf,
  }) => {
    expectTypeOf(builtinRemappers.summary.number).toEqualTypeOf<
      FieldRemapperEntry<'summary', 'number'>
    >()
    expectTypeOf(builtinRemappers.input.boolean.defaultVariant).toEqualTypeOf<
      'checkbox' | 'toggle'
    >()
  })

  test('register the built-in role map again', () => {
    const registry = new FieldRemappers()

    registry.registerRole('input', builtinRemappers.input)
  })

  test('wrap a built-in remapper to normalize additional stored values', () => {
    const registry = new FieldRemappers()
    const builtin = builtinRemappers.summary.boolean

    registry.registerRemappers('summary', {
      boolean: {
        ...builtin,
        remap: (value, field, record, fieldRegistry, report) =>
          builtin.remap(value === 't' ? true : value, field, record, fieldRegistry, report),
      },
    })
  })
})
