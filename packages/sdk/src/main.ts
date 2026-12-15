/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

export { App, Context, errors, HttpData, isStream } from '@usebacklit/foundation'
export type {
  Handler,
  Middleware,
  NextFn as Next,
  Resolver,
  User,
} from '@usebacklit/foundation/types'
export type { BacklitResponse } from '@usebacklit/protocol'

/**
 * The helpers of `ctx`, such as `ctx.redirect`, are macros of `sdk` on the
 * `Context` of `foundation`. The import adds them.
 */
import './resources/responses.ts'

export {
  BooleanFieldBuilder,
  FieldBuilder,
  fields,
  FieldsFactory,
  NumberFieldBuilder,
  TextFieldBuilder,
} from './fields/main.ts'
export { builtinRemappers, FieldRemappers, remappers } from './field_remappers/main.ts'
export { defineResource, Resource } from './resources/resource.ts'
export { ActionDefinition, ViewDefinition, ZoneDefinition } from './resources/definitions.ts'
export type * from './types/main.ts'
