/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

export type Cardinality = 'one' | 'many'
export type FieldBase = {
  key: string
  label: string
}

export type TextFormats = 'email' | 'url' | 'phone'
export type TextField = FieldBase & {
  kind: 'text'
  format?: TextFormats
  inputHint?: 'input' | 'textarea'
}

export type NumberFormats = 'integer' | 'decimal' | 'currency' | 'percent'
export type NumberField = FieldBase & {
  kind: 'number'
  format?: NumberFormats
  step?: number
}

export type BooleanField = FieldBase & {
  kind: 'boolean'
  displayHint?: 'check' | 'badge'
  inputHint?: 'checkbox' | 'toggle'
}

export type DateFormats = 'date' | 'datetime' | 'time' | 'relative'
export type DateField = FieldBase & {
  kind: 'date'
  format?: DateFormats
  inputHint?: 'picker' | 'input'
}

/**
 * The semantic tone an enum option's colour conveys ([[0053]]) — its meaning, not
 * a literal colour. The renderer maps it to a themed badge; an option with no
 * tone renders neutral.
 */
export type EnumTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export type EnumOption = { value: string; label: string; tone?: EnumTone }

export type EnumField = FieldBase & {
  kind: 'enum'
  options: EnumOption[]
  displayHint?: 'badge' | 'text'
  inputHint?: 'select' | 'radio' | 'checkboxes'
  cardinality?: Cardinality
}

export type RelationTarget = {
  resource: string
  displayKey: string
  linkIdentifier: string
}

export type RefField = FieldBase & {
  kind: 'ref'
  target: RelationTarget & {
    selectionKey?: string
    selectionIdentifier?: string
  }
  cardinality?: Cardinality
}

export type HasField = FieldBase & {
  kind: 'has'
  target: RelationTarget
  cardinality?: Cardinality
}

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
}

export type Field = Fields[keyof Fields]
