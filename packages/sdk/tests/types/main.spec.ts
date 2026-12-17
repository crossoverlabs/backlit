/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { errors as foundationErrors } from '@usebacklit/foundation'
import type { HttpErrorReporter as FoundationHttpErrorReporter } from '@usebacklit/foundation/types'
import type * as protocol from '@usebacklit/protocol'

import * as sdk from '../../src/main.ts'
import type {
  BacklitResponse,
  Block,
  ErrorResponse,
  Field,
  FieldBase,
  FieldRole,
  GetFieldKindsForRole,
  GetFieldRoleAndVariantFor,
  GetFieldRolesForKind,
  GetFieldVariantsFor,
  HttpErrorReporter,
  NumberFormat,
  NumberFormats,
  NumberPlainOptions,
  RedirectResponse,
  RefreshResponse,
  Slot,
  SuccessResponse,
  Tone,
  ZoneNode,
} from '../../src/main.ts'
import type * as sdkTypes from '../../src/types/main.ts'
import * as symbols from '../../src/symbols.ts'

test.group('Types | root entry | errors', () => {
  test('give the errors of foundation as errors', ({ expectTypeOf }) => {
    expectTypeOf(sdk.errors).toEqualTypeOf(foundationErrors)
    expectTypeOf(sdk.errors.E_MISSING_COOKIE).toBeConstructibleWith(['session'])
  })

  test('give no error of its own', ({ expectTypeOf }) => {
    expectTypeOf(sdk).not.toHaveProperty('E_MISSING_FIELD_REMAPPER')
    expectTypeOf(sdk).not.toHaveProperty('E_UNKNOWN_FIELD_REMAPPER_ROLE')
    expectTypeOf(sdk).not.toHaveProperty('E_MISSING_BAR_MAX')
    expectTypeOf(sdk).not.toHaveProperty('E_MISSING_SLIDER_RANGE')
  })
})

test.group('Types | root entry | symbols', () => {
  test('give the symbols from the symbols subpath', ({ expectTypeOf }) => {
    expectTypeOf(symbols.NODE_FOR).toBeSymbol()
    expectTypeOf(symbols.VALUE_FOR).toBeSymbol()
    expectTypeOf(symbols.FIELD_NAME).toBeSymbol()
    expectTypeOf(symbols.FIELD_VALUE).toBeSymbol()
    expectTypeOf(symbols.FIELD_ROW).toBeSymbol()
  })

  test('refuse the symbols from the root', ({ expectTypeOf }) => {
    expectTypeOf(sdk).not.toHaveProperty('NODE_FOR')
    expectTypeOf(sdk).not.toHaveProperty('VALUE_FOR')
    expectTypeOf(sdk).not.toHaveProperty('FIELD_NAME')
    expectTypeOf(sdk).not.toHaveProperty('FIELD_VALUE')
    expectTypeOf(sdk).not.toHaveProperty('FIELD_ROW')
  })
})

test.group('Types | root entry | constants', () => {
  test('give the header of the zone ID as a constant', ({ expectTypeOf }) => {
    expectTypeOf<typeof sdk.ZONE_ID_HEADER>().toEqualTypeOf<'x-backlit-zone-id'>()
  })
})

test.group('Types | root entry | types of foundation and protocol', () => {
  test('give HttpErrorReporter of foundation', ({ expectTypeOf }) => {
    expectTypeOf<HttpErrorReporter>().toEqualTypeOf<FoundationHttpErrorReporter>()
    expectTypeOf<sdkTypes.HttpErrorReporter>().toEqualTypeOf<FoundationHttpErrorReporter>()
  })

  test('give the field types of protocol', ({ expectTypeOf }) => {
    expectTypeOf<Field>().toEqualTypeOf<protocol.Field>()
    expectTypeOf<FieldBase>().toEqualTypeOf<protocol.FieldBase>()
    expectTypeOf<FieldRole>().toEqualTypeOf<protocol.FieldRole>()
    expectTypeOf<GetFieldKindsForRole<'summary'>>().toEqualTypeOf<
      protocol.GetFieldKindsForRole<'summary'>
    >()
    expectTypeOf<GetFieldRolesForKind<'boolean'>>().toEqualTypeOf<
      protocol.GetFieldRolesForKind<'boolean'>
    >()
    expectTypeOf<GetFieldVariantsFor<'summary', 'boolean'>>().toEqualTypeOf<
      protocol.GetFieldVariantsFor<'summary', 'boolean'>
    >()
    expectTypeOf<GetFieldRoleAndVariantFor<'boolean'>>().toEqualTypeOf<
      protocol.GetFieldRoleAndVariantFor<'boolean'>
    >()
  })

  test('give the number and tone types of protocol', ({ expectTypeOf }) => {
    expectTypeOf<NumberFormat>().toEqualTypeOf<protocol.NumberFormat>()
    expectTypeOf<NumberFormats>().toEqualTypeOf<protocol.NumberFormats>()
    expectTypeOf<NumberPlainOptions>().toEqualTypeOf<protocol.NumberPlainOptions>()
    expectTypeOf<Tone>().toEqualTypeOf<protocol.Tone>()
  })

  test('give the block and response types of protocol', ({ expectTypeOf }) => {
    expectTypeOf<Block>().toEqualTypeOf<protocol.Block>()
    expectTypeOf<Slot>().toEqualTypeOf<protocol.Slot>()
    expectTypeOf<ZoneNode>().toEqualTypeOf<protocol.ZoneNode>()
    expectTypeOf<BacklitResponse>().toEqualTypeOf<protocol.BacklitResponse>()
    expectTypeOf<SuccessResponse>().toEqualTypeOf<protocol.SuccessResponse>()
    expectTypeOf<RedirectResponse>().toEqualTypeOf<protocol.RedirectResponse>()
    expectTypeOf<RefreshResponse>().toEqualTypeOf<protocol.RefreshResponse>()
    expectTypeOf<ErrorResponse>().toEqualTypeOf<protocol.ErrorResponse>()
  })

  test('give the block and response types from the types subpath', ({ expectTypeOf }) => {
    expectTypeOf<sdkTypes.Block>().toEqualTypeOf<protocol.Block>()
    expectTypeOf<sdkTypes.Slot>().toEqualTypeOf<protocol.Slot>()
    expectTypeOf<sdkTypes.ZoneNode>().toEqualTypeOf<protocol.ZoneNode>()
    expectTypeOf<sdkTypes.BacklitResponse>().toEqualTypeOf<protocol.BacklitResponse>()
    expectTypeOf<sdkTypes.SuccessResponse>().toEqualTypeOf<protocol.SuccessResponse>()
    expectTypeOf<sdkTypes.RedirectResponse>().toEqualTypeOf<protocol.RedirectResponse>()
    expectTypeOf<sdkTypes.RefreshResponse>().toEqualTypeOf<protocol.RefreshResponse>()
    expectTypeOf<sdkTypes.ErrorResponse>().toEqualTypeOf<protocol.ErrorResponse>()
  })

  test('give the same types from the types subpath', ({ expectTypeOf }) => {
    expectTypeOf<sdkTypes.Field>().toEqualTypeOf<protocol.Field>()
    expectTypeOf<sdkTypes.FieldRole>().toEqualTypeOf<protocol.FieldRole>()
    expectTypeOf<sdkTypes.NumberFormats>().toEqualTypeOf<protocol.NumberFormats>()
    expectTypeOf<sdkTypes.Tone>().toEqualTypeOf<protocol.Tone>()
  })
})
