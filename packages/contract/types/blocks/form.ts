/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '../fields/main.ts'
import type { FieldRole } from '../fields/roles.ts'
import type { ZoneNode } from '../zone.ts'
import type { ActionPresentation, FormActionAddress } from '../targets.ts'
import type { Revealed } from '../conditions.ts'
import type { Block } from './main.ts'

/**
 * The block a payload is scoped to ([[0080]]). It is a container block with no
 * identity, no state and no callback, and it never refreshes on its own — it
 * scopes what is submitted, and submitting is not a fetch.
 *
 * The fields never sit on the form directly. They live in field-bearing blocks
 * inside the slot, which is what lets a form hold everything a real screen
 * needs alongside them — a panel around a group of inputs, a read-only block
 * showing what a lookup returned, a zone the server re-produces.
 *
 * The form names the action it submits to and nothing about how to reach it:
 * the node carries identity, the host builds the address ([[0004]]).
 */
export type FormNode = {
  kind: 'form'
  /**
   * The address of the action this form submits to ([[0094]]) — a form has no
   * identity of its own; it targets an action's. The action's schema is what
   * validated the form's field names at authoring time ([[0083]]); at runtime
   * the address is all that travels.
   *
   * The parts sit apart rather than as one combined string for the same
   * reason a zone carries `resource` and `view` apart ([[0021]]): they are
   * what the host builds a URL from ([[0004]]), and a string a renderer has
   * to split is a string a renderer can split wrongly.
   */
  target: FormActionAddress
  /**
   * The initial values the form opens with, keyed the way the payload is
   * shaped. An edit form seeds them from the record it edits; a create form
   * goes without and every control starts empty.
   *
   * Values reach here through the same per-kind remapping every data-carrying
   * node uses, so a raw adapter value is remapped to its field's wire shape. A
   * key with no field on screen passes through untouched — it is payload, not
   * display, so there is nothing to remap it toward.
   *
   * One shape is reserved vocabulary: a `{ value, label }` pair is a selected
   * option, the same split a native select's `<option>` has always carried
   * ([[0099]]). A looked-up ref's record initial emits as one — `value` is
   * what its pick wrote and seeds the control, `label` is the text the closed
   * picker shows — and an array of pairs is the same at cardinality many. A
   * scalar at a looked-up ref's key is valid too: it is the store's own value,
   * with no display line to offer.
   */
  initial?: Record<string, unknown>
  /**
   * What the submit control says, and what it does to the data ([[0183]]). The
   * control itself is the renderer's to draw and place ([[0059]]); the node
   * carries the wording and the meaning, and the renderer falls back to its own
   * wording when the label is left off.
   */
  submit?: {
    label: string
    /**
     * Marks the submit control as the one the screen wants ([[0183]]). It is
     * spelled out here, and not taken from `TargetPresentation`, because a
     * submit control carries no address and so shares none of the rest.
     */
    primary?: boolean
  } & ActionPresentation
  /**
   * Offers a control that puts the controls back to `initial`. Clearing is
   * client behaviour, not an action — nothing travels when it runs — so like
   * `submit` it is data the renderer draws from, never a block. A form without
   * one simply shows no clear control, which is most forms.
   */
  clear?: {
    label: string
  }
  slots: {
    /**
     * Anything a page can hold, drawn in the order it was given. A zone is
     * admitted the way every slot admits one ([[0061]]), which is what a
     * basket total or a server-decided region control sits in.
     */
    content: (Block | ZoneNode)[]
  }
}

/**
 * A run of fields that submit flat: each field's value travels at its own key
 * ([[0080]]). It is one of the field-bearing blocks a form's slot holds, sorted
 * by the shape it submits rather than by how it looks.
 *
 * The fields are the same nodes a table or a datalist carries — a form renders
 * an enum as a select where a table renders it as a badge, and that difference
 * belongs to the renderer, driven by the variants on the field ([[0068]]).
 *
 * A group field submits the way it displays: one object at the group's key,
 * holding its children. Picking a group into a form is opting into that nested
 * shape — the action's schema must expect an object there, and what is inside
 * it is the group's own business, past where the name check reaches. An author
 * who wants the keys flat declares them as fields of their own instead of
 * reaching for a group.
 */
export type FormFieldsNode = Revealed & {
  kind: 'form-fields'
  /** The fields, in the order they are drawn. */
  fields: Field[]
  /** Role selections keyed by field name. Fields left out use the input role. */
  roles?: Partial<Record<string, FieldRole>>
  /**
   * Sets of field names that sit side by side, same as a datalist's peers: it
   * states which fields belong together and nothing about how they are drawn.
   * A field left out of every set stands on its own, which is the ordinary
   * case.
   */
  peers?: string[][]
}

/**
 * One run of fields repeated as many times as the person needs, submitting as
 * an array of objects at the repeater's key ([[0147]]) — the line items of an
 * order, the contacts of an account. Each row is the same run: the template
 * travels once and the renderer draws it once per row.
 *
 * Rows are client data. Adding and removing one is a client edit of current
 * form data and makes no request. The row count is not on the node: it comes
 * from the form's initial values, or from `limits.min` when they hold none.
 *
 * A condition on a field inside the row reads that row, with the row as root.
 * From outside, a quantifier reads across the rows. A row cannot read a
 * form-level path.
 */
export type FormRepeaterNode = Revealed & {
  kind: 'form-repeater'
  /** The key the rows submit under — the array in the action's input. */
  name: string
  /** The row template: the fields of one row, in the order they are drawn. */
  fields: Field[]
  /** Role selections keyed by field name. Fields left out use the input role. */
  roles?: Partial<Record<string, FieldRole>>
  /** Sets of field names that sit side by side within a row. */
  peers?: string[][]
  /** What the control that adds a row says; the renderer falls back to its own. */
  add?: {
    label: string
  }
  /** What the control that removes a row says; the renderer falls back to its own. */
  remove?: {
    label: string
  }
  /**
   * What names a row — "Line", drawn as "Line 1", "Line 2". A repeater without
   * one numbers its rows and nothing more.
   */
  rowTitle?: string
  /**
   * How many rows the person can hold. `min` rows open empty when the initial
   * values hold none, and the remove control stops at `min`; the add control
   * stops at `max`. Both are client affordances: the action's schema is what
   * validates the count.
   */
  limits?: {
    min?: number
    max?: number
  }
}
