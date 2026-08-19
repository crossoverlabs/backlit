/*
 * THROWAWAY PROTOTYPE — not @backlit/contract.
 *
 * A local sketch of the form half of the protocol, written only so the frontend
 * has something concrete to render. Nothing here is a decision; it exists to be
 * proved wrong cheaply.
 *
 * This revision replaces the path->value condition record with the structured
 * grammar the design settled on, and lets a condition sit at every level: a
 * section, a panel, a run of fields, and one field.
 */

/**
 * One comparison. The right side is a literal frozen by the server at render
 * time, or `ref` — another draft path read live on the client. Never both.
 */
export type Comparison =
  | { path: string; op: 'eq' | 'neq' | 'in' | 'notIn' | 'gt' | 'gte' | 'lt' | 'lte'; value: unknown }
  | { path: string; op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte'; ref: string }
  | { path: string; op: 'truthy' }

/**
 * The condition tree. `some` quantifies over an array path: the inner
 * condition runs against each row, with the row as its root.
 */
export type Condition =
  | Comparison
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { some: { path: string; where: Condition } }

/**
 * Carried by everything that can sit inside a form — a section, a panel, a run
 * of fields, one field. The two are independent: a block may hide on one
 * condition and disable on another. Inside a repeater row, paths are read
 * against the row.
 */
export type Conditioned = {
  /** Absent means always shown. */
  reveal?: Condition
  /** Absent means always enabled. */
  enable?: Condition
}

export type TextField = Conditioned & {
  kind: 'text'
  key: string
  label: string
  description?: string
  format?: 'email' | 'url' | 'phone'
  secret?: boolean
}

export type BooleanField = Conditioned & {
  kind: 'boolean'
  key: string
  label: string
  description?: string
  inputHint?: 'checkbox' | 'toggle'
}

export type EnumField = Conditioned & {
  kind: 'enum'
  key: string
  label: string
  description?: string
  options: { value: string; label: string }[]
  inputHint?: 'select' | 'radio'
}

export type NumberField = Conditioned & {
  kind: 'number'
  key: string
  label: string
  description?: string
  format?: 'integer' | 'currency'
}

/**
 * The counterpart of HTML's hidden input: registered, submitting, readable by
 * conditions, never drawn. The declared way to put server context in the
 * draft — every draft key has an owning field, and this is the owner for
 * values no visible control edits.
 */
export type HiddenField = Conditioned & {
  kind: 'hidden'
  key: string
}

export type Field = TextField | BooleanField | EnumField | NumberField | HiddenField

/** A run of fields that submit at their own keys. */
export type FormFieldsNode = Conditioned & {
  kind: 'form-fields'
  fields: Field[]
  /** Field keys that read as peers and should share a row. */
  rows?: string[][]
}

/** A run of fields that submit nested under `key`. */
export type FormGroupNode = Conditioned & {
  kind: 'form-group'
  key: string
  label: string
  fields: Field[]
}

/**
 * A region the server re-produces on demand.
 *
 * `needs` is both the trigger (a change to any of these paths refreshes this
 * zone) and the projection (these paths, and nothing else, are what the
 * refresh request carries).
 */
export type FormZoneNode = Conditioned & {
  kind: 'zone'
  id: string
  resource: string
  view: string
  needs: string[]
  /**
   * The field paths this zone's content writes to. Stated by the producer, not
   * worked out by the client. Used for one thing: when a refresh returns
   * without a path the previous answer had, that value is stale and goes.
   */
  produces: string[]
  slots: { content: FormBlock[] }
}

/**
 * A repeating row of fields, submitting as an array of objects at `key`. Each
 * row's fields are addressed by index — `lines.0.quantity` — and a condition
 * on a field inside a row is evaluated against that row, not the form.
 */
export type FormRepeaterNode = Conditioned & {
  kind: 'form-repeater'
  key: string
  label: string
  fields: Field[]
  addLabel: string
}

/**
 * Read-only key/value display. It carries its own `data` and renders no
 * inputs, so nothing here is registered and nothing reaches the payload.
 */
export type DatalistNode = Conditioned & {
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
export type PanelNode = Conditioned & {
  kind: 'panel'
  title: string
  description?: string
  slots: { content: FormBlock[] }
}

/** A page-level band holding blocks and panels. Stands in for the real section. */
export type SectionNode = Conditioned & {
  kind: 'section'
  title: string
  description?: string
  slots: { content: (FormBlock | PanelNode)[] }
}

export type FormContent = FormBlock | PanelNode | SectionNode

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
  slots: { content: FormContent[] }
}
