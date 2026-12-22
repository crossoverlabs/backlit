/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NoteBlockBuilder } from './note_block_builder.ts'
import type { RatingFieldBuilder, RatingFieldOptions } from './rating_field_builder.ts'

/**
 * Declare test macros and getters on `Context`. TypeScript maps
 * `@usebacklit/sdk` to `src/main.ts`, so these declarations extend the same
 * module as `src/resources/responses.ts`.
 *
 * Extend `FieldsFactory` with a builder for the custom `rating` field and
 * `BlocksFactory` with a builder for the custom `note` block.
 */
declare module '@usebacklit/sdk' {
  interface Context {
    can(ability: string): boolean
    locale: string
  }

  interface FieldsFactory {
    rating<Name extends string>(name: Name, options?: RatingFieldOptions): RatingFieldBuilder<Name>
  }

  interface BlocksFactory {
    note(title: string): NoteBlockBuilder
  }
}

/**
 * Declare a `note` block so tests can render content without relying on
 * a built-in block kind.
 */
declare module '@usebacklit/protocol' {
  interface Blocks {
    note: { kind: 'note'; title: string }
  }
}
