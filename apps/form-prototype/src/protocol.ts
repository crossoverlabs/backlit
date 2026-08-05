/*
 * THROWAWAY PROTOTYPE — not @backlit/contract.
 *
 * A local sketch of the form half of the protocol, written only so the frontend
 * has something concrete to render. Nothing here is a decision; it exists to be
 * proved wrong cheaply.
 */

/**
 * A reveal condition: field path -> expected value. The record is an AND, and
 * there is deliberately no way to say OR — needing OR is the signal that the
 * thing belongs in a zone, where the server can run arbitrary logic.
 *
 * An array value means "one of". `true` and any scalar mean equality. A `null`
 * value means "just be truthy".
 */
export type Condition = Record<string, unknown>

/**
 * Carried by every block that can sit inside a form, which is all of them. Five
 * kinds needed these two properties before it was worth extracting, and that the
 * count kept rising is the observation — reveal is not a property of any
 * particular block, it is a property of being inside a form.
 */
export type Revealable = {
  reveal?: Condition
  revealNegated?: boolean
}

export type TextField = {
  kind: 'text'
  key: string
  label: string
  description?: string
  format?: 'email' | 'url' | 'phone'
  secret?: boolean
}

export type BooleanField = {
  kind: 'boolean'
  key: string
  label: string
  description?: string
  inputHint?: 'checkbox' | 'toggle'
}

export type EnumField = {
  kind: 'enum'
  key: string
  label: string
  description?: string
  options: { value: string; label: string }[]
  inputHint?: 'select' | 'radio'
}

export type NumberField = {
  kind: 'number'
  key: string
  label: string
  description?: string
  format?: 'integer' | 'currency'
}

export type Field = TextField | BooleanField | EnumField | NumberField

/** A run of fields that submit at their own keys. */
export type FormFieldsNode = Revealable & {
  kind: 'form-fields'
  fields: Field[]
  /** Field keys that read as peers and should share a row. */
  rows?: string[][]
}

/** A run of fields that submit nested under `key`. */
export type FormGroupNode = Revealable & {
  kind: 'form-group'
  key: string
  label: string
  fields: Field[]
}

/**
 * A region the server re-produces on demand.
 *
 * `needs` is the whole of the design being tested: it is both the trigger (a
 * change to any of these paths refreshes this zone) and the projection (these
 * paths, and nothing else, are what the refresh request carries).
 */
export type FormZoneNode = Revealable & {
  kind: 'zone'
  id: string
  resource: string
  view: string
  needs: string[]
  /**
   * The field paths this zone's content writes to.
   *
   * Stated rather than worked out by the client. Deriving it means walking the
   * produced tree and knowing, per block kind, which of its fields are inputs and
   * which are display — a `datalist` inside a zone has fields that write nothing,
   * a `panel` holds blocks that do, and a host can register block kinds the client
   * has never heard of. The producer just built this content and needs no walk to
   * know what is in it.
   *
   * The client uses it for one thing: when a refresh returns without a path the
   * previous answer had, that value is stale and goes.
   */
  produces: string[]
  slots: { content: FormBlock[] }
}

/**
 * A repeating row of fields, submitting as an array of objects at `key`. Each
 * row's fields are addressed by index — `lines.0.quantity` — so a condition
 * inside a row is written against the row rather than the form.
 */
export type FormRepeaterNode = Revealable & {
  kind: 'form-repeater'
  key: string
  label: string
  fields: Field[]
  addLabel: string
  /** A row's own conditionals, keyed by the field they govern. */
  rowReveal?: Record<string, Condition>
}

/**
 * Read-only key/value display. It carries its own `data` and renders no inputs,
 * so nothing here is registered, nothing is watched, and nothing reaches the
 * payload — which is the whole point of it being a separate kind from
 * `form-fields` rather than a flag on it.
 */
export type DatalistNode = Revealable & {
  kind: 'datalist'
  fields: Field[]
  data: Record<string, unknown>
}

export type FormSubmitNode = {
  kind: 'form-submit'
  label: string
}

export type FormBlock =
  | FormFieldsNode
  | FormGroupNode
  | FormRepeaterNode
  | DatalistNode
  | FormZoneNode
  | FormSubmitNode

/** Chrome around a run of blocks. Stands in for the real panel. */
export type PanelNode = {
  kind: 'panel'
  title: string
  description?: string
  slots: { content: FormBlock[] }
}

export type FormNode = {
  kind: 'form'
  id: string
  resource: string
  view: string
  action: string
  title: string
  description?: string
  /** Seed values for the draft, keyed the same way the payload submits. */
  initial: Record<string, unknown>
  slots: { content: (FormBlock | PanelNode)[] }
}
