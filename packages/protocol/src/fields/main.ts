/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BooleanField } from './boolean.ts'
import type { TextField } from './text.ts'
import type { NumberField } from './number.ts'

export type * from './base.ts'
export type * from './roles.ts'
export type * from './boolean.ts'
export type * from './text.ts'
export type * from './number.ts'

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
 * declare module '@usebacklit/protocol' {
 *   interface Fields {
 *     avatar: AvatarField
 *   }
 * }
 * ```
 *
 * Each member's value must be a `FieldBase & { kind: '<key>' }` whose `kind`
 * literal equals its key, or it will not slot into the discriminated union.
 * It also carries `GetFieldRoleAndVariantFor<'<key>'>`, the role and the
 * variant that the server picked for the node.
 */
export interface Fields {
  boolean: BooleanField
  text: TextField
  number: NumberField
}

export type Field = Fields[keyof Fields]
