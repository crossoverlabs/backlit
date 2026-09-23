/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextField } from './text.ts'
import type { NumberField } from './number.ts'
import type { BooleanField } from './boolean.ts'
import type { DateField } from './date.ts'
import type { EnumField } from './enum.ts'
import type { RefField } from './ref.ts'
import type { HasField } from './has.ts'
import type { GroupField } from './group.ts'
import type { JsonField } from './json.ts'
import type { ImageField } from './image.ts'

export * from './base.ts'
export * from './roles.ts'
export * from './lookup_variants.ts'
export * from './text.ts'
export * from './number.ts'
export * from './boolean.ts'
export * from './date.ts'
export * from './enum.ts'
export * from './ref.ts'
export * from './has.ts'
export * from './group.ts'
export * from './json.ts'
export * from './image.ts'

/**
 * The registry of field kinds, keyed by each kind's `kind` discriminant. `Field`
 * is derived from it, so this interface — not a hand-written union — is the one
 * place the set of kinds is declared.
 *
 * A host adds a kind by merging into this interface. Because `Field` is the
 * indexed access `Fields[keyof Fields]` (resolved lazily against the merged
 * interface, not frozen at declaration), the augmented member flows into `Field`,
 * `Field['kind']`, `Extract<Field, { kind }>` and every consumer automatically:
 *
 * ```ts
 * declare module '@backlit/contract' {
 *   interface Fields {
 *     image: ImageField
 *   }
 * }
 * ```
 *
 * Each member's value must be a `FieldBase & { kind: '<key>' }` whose `kind`
 * literal equals its key, or it will not slot into the discriminated union.
 */
export interface Fields {
  text: TextField
  number: NumberField
  boolean: BooleanField
  date: DateField
  enum: EnumField
  ref: RefField
  has: HasField
  group: GroupField
  json: JsonField
  image: ImageField
}

export type Field = Fields[keyof Fields]
