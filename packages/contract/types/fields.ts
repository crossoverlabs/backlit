/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from './tone.ts'

export type Cardinality = 'one' | 'many'
export type FieldBase = {
  /** The field's name — the key its value travels under in data and initial values. */
  name: string
  label: string
  /**
   * A line of supporting text for the label. It is declared with the field, so
   * the same wording reaches a datalist, a form and a table header without
   * being restated at each one.
   */
  description?: string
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

export type EnumOption = { value: string; label: string; tone?: Tone }

export type EnumField = FieldBase & {
  kind: 'enum'
  options: EnumOption[]
  displayHint?: 'badge' | 'text'
  inputHint?: 'select' | 'radio' | 'checkboxes'
  cardinality?: Cardinality
}

export type RelationTarget = {
  resource: string
  /**
   * The view on that resource one of these records is shown by — a view with
   * params ([[0094]]). It is named at authoring time by passing the view
   * itself, so a view whose params a relation cannot fill cannot be named
   * here.
   */
  view: string
  /** The key on the related record holding the text a link shows. */
  displayKey: string
  /**
   * The keys to read off the related record to fill the view's params, in the
   * view's declared order ([[0094]]) — the renderer reads them per record to
   * build each link's address tail. Param names never cross the wire.
   */
  params: string[]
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
 * Several fields that are one property of the record. An address written over
 * five fields is one `Address`, not five properties a renderer happens to
 * stack.
 *
 * Grouping is decided where a screen is composed rather than where a resource is
 * declared, so the record arrives flat and the children are read from it under
 * their own names. What travels is an object at the group's name holding those
 * children, which is what lets whatever draws it recurse the same way at every
 * level.
 *
 * The label is required, as it is on every field. A group with no label says
 * only "draw these together", which is a layout instruction rather than a
 * statement about the record, and how the parts are laid out belongs to
 * whatever is drawing them.
 */
export type GroupField = FieldBase & {
  kind: 'group'
  fields: Field[]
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
  group: GroupField
}

export type Field = Fields[keyof Fields]
