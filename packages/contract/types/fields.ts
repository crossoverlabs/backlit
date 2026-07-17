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

export type EnumField = FieldBase & {
  kind: 'enum'
  options: { value: string; label: string }[]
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

export type Field =
  TextField | NumberField | BooleanField | DateField | EnumField | RefField | HasField
