/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type {
  HandlerExecutor as FoundationHandlerExecutor,
  ZonesReference as FoundationZonesReference,
} from '@usebacklit/foundation'
import type {
  CreateContextOptions as FoundationCreateContextOptions,
  Defect as FoundationDefect,
  DefectReporter as FoundationDefectReporter,
  HandlerResult as FoundationHandlerResult,
  HttpErrorReporter as FoundationHttpErrorReporter,
} from '@usebacklit/foundation/types'
import type * as protocol from '@usebacklit/protocol'

import * as sdk from '../../src/main.ts'
import type {
  BacklitResponse,
  Block,
  CalloutBlock,
  CreateContextOptions,
  Defect,
  DefectReporter,
  EmbedNode,
  ErrorResponse,
  Field,
  FieldBase,
  FieldRole,
  GetFieldKindsForRole,
  GetFieldRoleAndVariantFor,
  GetFieldRolesForKind,
  GetFieldVariantsFor,
  HandlerExecutor,
  HandlerResult,
  HttpErrorReporter,
  InferStateValue,
  NumberFormat,
  NumberFormats,
  NumberPlainOptions,
  ParsedState,
  RawStateRecord,
  RawStateValue,
  RedirectResponse,
  RefreshResponse,
  Slot,
  StateDefinitionContract,
  StateDefinitions,
  SuccessResponse,
  Tone,
  ZoneAddress,
  ZoneNode,
  ZonesReference,
} from '../../src/main.ts'
import type * as sdkTypes from '../../src/types/main.ts'
import * as symbols from '../../src/symbols.ts'

test.group('Types | root entry | errors', () => {
  test('exclude field remapper and range errors from the SDK root', ({ expectTypeOf }) => {
    expectTypeOf(sdk).not.toHaveProperty('E_MISSING_FIELD_REMAPPER')
    expectTypeOf(sdk).not.toHaveProperty('E_UNKNOWN_FIELD_REMAPPER_ROLE')
    expectTypeOf(sdk).not.toHaveProperty('E_MISSING_BAR_MAX')
    expectTypeOf(sdk).not.toHaveProperty('E_MISSING_SLIDER_RANGE')
  })
})

test.group('Types | root entry | symbols', () => {
  test('export symbols through the symbols subpath', ({ expectTypeOf }) => {
    expectTypeOf(symbols.TO_NODE).toBeSymbol()
    expectTypeOf(symbols.NODE_FOR).toBeSymbol()
    expectTypeOf(symbols.VALUE_FOR).toBeSymbol()
    expectTypeOf(symbols.FIELD_NAME).toBeSymbol()
    expectTypeOf(symbols.FIELD_VALUE).toBeSymbol()
  })

  test('export TO_NODE from the SDK root and keep field symbols on the symbols subpath', ({
    expectTypeOf,
  }) => {
    expectTypeOf(sdk.TO_NODE).toBeSymbol()
    expectTypeOf(sdk).not.toHaveProperty('NODE_FOR')
    expectTypeOf(sdk).not.toHaveProperty('VALUE_FOR')
    expectTypeOf(sdk).not.toHaveProperty('FIELD_NAME')
    expectTypeOf(sdk).not.toHaveProperty('FIELD_VALUE')
  })
})

test.group('Types | root entry | constants', () => {
  test('exclude ZONE_ID_HEADER, defineState and state DSL from the SDK root', ({
    expectTypeOf,
  }) => {
    expectTypeOf(sdk).not.toHaveProperty('ZONE_ID_HEADER')
    expectTypeOf(sdk).not.toHaveProperty('defineState')
    expectTypeOf(sdk).not.toHaveProperty('state')
  })

  test('export ZoneEmbedBuilder from the SDK root', ({ expectTypeOf }) => {
    const totals = sdk.defineResource('invoices').zone('totals')
    expectTypeOf(new sdk.ZoneEmbedBuilder(totals)).toEqualTypeOf<sdk.ZoneEmbedBuilder>()
  })
})

test.group('Types | root entry | types of foundation and protocol', () => {
  test('export the same ResolverContract from the SDK root and types entry', ({ expectTypeOf }) => {
    expectTypeOf<sdkTypes.ResolverContract>().toEqualTypeOf<sdk.ResolverContract>()
  })

  test('re-export HttpErrorReporter, Defect, DefectReporter, HandlerExecutor and ZonesReference from Foundation', ({
    expectTypeOf,
  }) => {
    expectTypeOf<HttpErrorReporter>().toEqualTypeOf<FoundationHttpErrorReporter>()
    expectTypeOf<sdkTypes.HttpErrorReporter>().toEqualTypeOf<FoundationHttpErrorReporter>()
    expectTypeOf<Defect>().toEqualTypeOf<FoundationDefect>()
    expectTypeOf<sdkTypes.Defect>().toEqualTypeOf<FoundationDefect>()
    expectTypeOf<DefectReporter>().toEqualTypeOf<FoundationDefectReporter>()
    expectTypeOf<sdkTypes.DefectReporter>().toEqualTypeOf<FoundationDefectReporter>()
    expectTypeOf(sdk.HandlerExecutor).toEqualTypeOf<typeof FoundationHandlerExecutor>()
    expectTypeOf<HandlerExecutor>().toEqualTypeOf<FoundationHandlerExecutor>()
    expectTypeOf(sdk.ZonesReference).toEqualTypeOf<typeof FoundationZonesReference>()
    expectTypeOf<ZonesReference>().toEqualTypeOf<FoundationZonesReference>()
    expectTypeOf<HandlerResult>().toEqualTypeOf<FoundationHandlerResult>()
    expectTypeOf<sdkTypes.HandlerResult>().toEqualTypeOf<FoundationHandlerResult>()
    expectTypeOf<CreateContextOptions>().toEqualTypeOf<FoundationCreateContextOptions>()
    expectTypeOf<sdkTypes.CreateContextOptions>().toEqualTypeOf<FoundationCreateContextOptions>()
  })

  test('re-export protocol field types', ({ expectTypeOf }) => {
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

  test('re-export protocol number and tone types', ({ expectTypeOf }) => {
    expectTypeOf<NumberFormat>().toEqualTypeOf<protocol.NumberFormat>()
    expectTypeOf<NumberFormats>().toEqualTypeOf<protocol.NumberFormats>()
    expectTypeOf<NumberPlainOptions>().toEqualTypeOf<protocol.NumberPlainOptions>()
    expectTypeOf<Tone>().toEqualTypeOf<protocol.Tone>()
  })

  test('re-export protocol block and response types', ({ expectTypeOf }) => {
    expectTypeOf<Block>().toEqualTypeOf<protocol.Block>()
    expectTypeOf<CalloutBlock>().toEqualTypeOf<protocol.CalloutBlock>()
    expectTypeOf<EmbedNode>().toEqualTypeOf<protocol.EmbedNode>()
    expectTypeOf<ZoneNode>().toEqualTypeOf<protocol.ZoneNode>()
    expectTypeOf<Slot>().toEqualTypeOf<protocol.Slot>()
    expectTypeOf<ZoneAddress>().toEqualTypeOf<protocol.ZoneAddress>()
    expectTypeOf<BacklitResponse>().toEqualTypeOf<protocol.BacklitResponse>()
    expectTypeOf<SuccessResponse>().toEqualTypeOf<protocol.SuccessResponse>()
    expectTypeOf<RedirectResponse>().toEqualTypeOf<protocol.RedirectResponse>()
    expectTypeOf<RefreshResponse>().toEqualTypeOf<protocol.RefreshResponse>()
    expectTypeOf<ErrorResponse>().toEqualTypeOf<protocol.ErrorResponse>()
  })

  test('export block and response types through the types subpath', ({ expectTypeOf }) => {
    expectTypeOf<sdkTypes.Block>().toEqualTypeOf<protocol.Block>()
    expectTypeOf<sdkTypes.CalloutBlock>().toEqualTypeOf<protocol.CalloutBlock>()
    expectTypeOf<sdkTypes.EmbedNode>().toEqualTypeOf<protocol.EmbedNode>()
    expectTypeOf<sdkTypes.ZoneNode>().toEqualTypeOf<protocol.ZoneNode>()
    expectTypeOf<sdkTypes.Slot>().toEqualTypeOf<protocol.Slot>()
    expectTypeOf<sdkTypes.ZoneAddress>().toEqualTypeOf<protocol.ZoneAddress>()
    expectTypeOf<sdkTypes.BacklitResponse>().toEqualTypeOf<protocol.BacklitResponse>()
    expectTypeOf<sdkTypes.SuccessResponse>().toEqualTypeOf<protocol.SuccessResponse>()
    expectTypeOf<sdkTypes.RedirectResponse>().toEqualTypeOf<protocol.RedirectResponse>()
    expectTypeOf<sdkTypes.RefreshResponse>().toEqualTypeOf<protocol.RefreshResponse>()
    expectTypeOf<sdkTypes.ErrorResponse>().toEqualTypeOf<protocol.ErrorResponse>()
  })

  test('match the corresponding exports from the types subpath', ({ expectTypeOf }) => {
    expectTypeOf<sdkTypes.Field>().toEqualTypeOf<protocol.Field>()
    expectTypeOf<sdkTypes.FieldRole>().toEqualTypeOf<protocol.FieldRole>()
    expectTypeOf<sdkTypes.NumberFormats>().toEqualTypeOf<protocol.NumberFormats>()
    expectTypeOf<sdkTypes.Tone>().toEqualTypeOf<protocol.Tone>()
    expectTypeOf<RawStateValue>().toEqualTypeOf<protocol.RawStateValue>()
    expectTypeOf<RawStateRecord>().toEqualTypeOf<protocol.RawStateRecord>()
    expectTypeOf<sdkTypes.RawStateValue>().toEqualTypeOf<protocol.RawStateValue>()
    expectTypeOf<sdkTypes.RawStateRecord>().toEqualTypeOf<protocol.RawStateRecord>()
    expectTypeOf<sdkTypes.StateDefinitionContract>().toEqualTypeOf<StateDefinitionContract>()
    expectTypeOf<sdkTypes.StateDefinitions>().toEqualTypeOf<StateDefinitions>()
    expectTypeOf<sdkTypes.InferStateValue<StateDefinitionContract<number>>>().toEqualTypeOf<
      InferStateValue<StateDefinitionContract<number>>
    >()
    expectTypeOf<sdkTypes.ParsedState<{ page: StateDefinitionContract<number> }>>().toEqualTypeOf<
      ParsedState<{ page: StateDefinitionContract<number> }>
    >()
  })
})
