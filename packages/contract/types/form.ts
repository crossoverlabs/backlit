/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from './fields.ts'
import type { Block } from './blocks.ts'
import type { ZoneNode } from './zone.ts'

/**
 * The boundary submission is scoped to ([[0080]]). It is a block with an
 * authored slot, not a host: it has no identity, no state and no callback, and
 * it never refreshes on its own — it scopes what is submitted, and submission
 * is not a fetch.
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
  /** The resource the action belongs to, the first half of the address. */
  resource: string
  /**
   * The id of the action this form submits to, unique within its resource. The
   * action's schema is what validated the form's field names at authoring time
   * ([[0083]]); at runtime the identity is all that travels.
   *
   * It is the pair rather than one qualified name for the same reason a zone
   * carries `resource` and `view` apart ([[0021]]): the halves are what the
   * host builds an address from ([[0004]]), and a name a renderer has to split
   * is a name a renderer can split wrongly.
   */
  action: string
  /**
   * The row this form edits, when it edits one ([[0093]]). It is the id the row
   * view was addressed with, and the invocation is addressed with it in turn; a
   * create form has none.
   *
   * It is on the node rather than in the payload because it is not something
   * the person filled in. A submission is what the form's controls hold, and
   * identity has no control — so the split is identity in the address, data in
   * the body. That is also the safer half: the schema validates what was typed,
   * and which row it applies to is not something a submission can rewrite.
   */
  rowId?: string
  /**
   * The draft the form opens with, keyed the way the submission is shaped. An
   * edit form seeds it with the row it edits; a create form goes without and
   * every control starts empty.
   *
   * Values reach here through the same per-kind remapping every data-carrying
   * node uses, so a raw adapter value is coerced to its field's wire shape. A
   * key with no field on screen passes through untouched — it is payload, not
   * display, so there is nothing to coerce it toward.
   */
  initial?: Record<string, unknown>
  /**
   * What the submit control says. The control itself is interaction chrome and
   * the renderer draws and places it ([[0059]]); the node only carries the
   * wording, and the renderer falls back to its own when it is left off.
   */
  submit?: {
    label: string
  }
  /**
   * Offers a control that puts the draft back to `initial`. Clearing is client
   * behaviour, not an action — nothing travels when it runs — so like `submit`
   * it is data the renderer draws from, never a block. A form without one
   * simply shows no clear control, which is most forms.
   */
  clear?: {
    label: string
  }
  slots: {
    /**
     * Anything a page can hold, drawn in the order it was given. A zone is
     * admitted the way every authored slot admits one ([[0061]]), which is what
     * a basket total or a server-decided region control sits in.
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
 * belongs to the renderer, driven by the hints on the field ([[0068]]).
 *
 * A group field submits the way it displays: one object at the group's key,
 * holding its children. Picking a group into a form is opting into that nested
 * shape — the action's schema must expect an object there, and what is inside
 * it is the group's own business, past where the name check reaches. An author
 * who wants the columns flat declares them as fields of their own instead of
 * reaching for a group.
 */
export type FormFieldsNode = {
  kind: 'form-fields'
  /** The fields, in the order they are drawn. */
  fields: Field[]
  /**
   * Sets of field keys that read as peers, same as a datalist's rows: it states
   * which fields belong together and nothing about how they are drawn. A field
   * left out of every set stands on its own, which is the ordinary case.
   */
  rows?: string[][]
}
