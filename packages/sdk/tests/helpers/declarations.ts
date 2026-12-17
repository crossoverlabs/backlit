/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RatingFieldBuilder, RatingFieldOptions } from './rating_field_builder.ts'

/**
 * Declare test macros and getters on `Context` and `HttpData`. TypeScript
 * maps `@usebacklit/sdk` to `src/main.ts`, so these declarations extend
 * the same module as `src/resources/responses.ts`.
 *
 * Extend `FieldsFactory` with a builder for the custom `rating` field.
 */
declare module '@usebacklit/sdk' {
  interface Context {
    can(ability: string): boolean
    locale: string
  }

  interface HttpData {
    accepts(type: string): boolean
    requestId: string
  }

  interface FieldsFactory {
    rating<Name extends string>(name: Name, options?: RatingFieldOptions): RatingFieldBuilder<Name>
  }
}
