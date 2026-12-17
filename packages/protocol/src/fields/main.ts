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
 * Register field types by `kind`. Extend this interface through declaration
 * merging to add a field kind. Because `Field` uses `Fields[keyof Fields]`, each
 * addition automatically updates the union, its `kind` property and types
 * derived with `Extract`.
 *
 * ```ts
 * declare module '@usebacklit/protocol' {
 *   interface Fields {
 *     avatar: AvatarField
 *   }
 * }
 * ```
 *
 * Set each field’s `kind` to its registry key. The `Field` union includes
 * every registered type, even when its `kind` differs from its key.
 * Combine `FieldBase & { kind: '<key>' }` with `GetFieldRoleAndVariantFor<'<key>'>`
 * to include the role and variant selected by the server.
 */
export interface Fields {
  boolean: BooleanField
  text: TextField
  number: NumberField
}

export type Field = Fields[keyof Fields]
