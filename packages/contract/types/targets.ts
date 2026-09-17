/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionIntent } from './action_intent.ts'
import type { ConditionOperand } from './conditions.ts'
import type { FormNode } from './blocks/form.ts'
import type { SearchParams } from './search_params.ts'

/**
 * The surface a target opens in. Absent reads as `page`: the view replaces
 * the current one. `modal` and `drawer` open the view over the current one,
 * with its own URL — a fresh load of that URL renders it as a page.
 */
export type TargetMode = 'page' | 'modal' | 'drawer'

/** The address fields shared by links and standalone visit controls. */
export type ViewTargetAddress = {
  resource: string
  view: string
  mode?: TargetMode
}

/** A navigation address attached to existing content ([[0128]]). */
export type LinkTargetAddress = ViewTargetAddress & {
  kind: 'link'
}

/** A navigation address owned by a standalone control ([[0157]]). */
export type VisitTargetAddress = ViewTargetAddress & {
  kind: 'visit'
}

export type TargetPresentation = {
  text?: string
  icon?: string
  tooltip?: string
  /**
   * Marks the control the screen wants ([[0183]]). It sits here, and not with
   * the intent, because importance is not an effect on the data: a create
   * control that navigates to a form is the main control of its section, and
   * it is a visit.
   *
   * It selects no colour of its own. It raises the weight of the colour that
   * is already there, so a destructive action fills instead of outlining, and
   * the placement still picks the shape — a menu entry has one weight, so it
   * does not read this.
   */
  primary?: boolean
}

/**
 * What an action shows about itself beyond a control's own presentation
 * ([[0183]]). It is not on `TargetPresentation`, because a visit target shares
 * that type and a link has no effect on the data.
 *
 * It is independent of `primary`. An action can hold either, both or neither:
 * a cancel control holds neither, a create control is the main control and
 * removes nothing, a delete entry in an overflow menu removes data and is not
 * the main control, and the submit control of a delete form is both.
 */
export type ActionPresentation = {
  /** What the action does to the data. Absent reads as `neutral`. */
  intent?: ActionIntent
}

/**
 * The values that complete a navigation address for one record. `search`
 * is the state the target view opens with ([[0169]]): the same object the
 * host router reads and writes, so a bar or a tile can lead to a filtered
 * list. Absent, the view opens with an empty state.
 */
export type LinkTargetValue = {
  args?: unknown[]
  search?: SearchParams
}

/** A complete navigation attachment. It does not own presentation. */
export type LinkTarget = LinkTargetAddress & LinkTargetValue

/** The values of a standalone visit control. */
export type VisitTargetValue = TargetPresentation & LinkTargetValue

/** A complete standalone visit control. */
export type VisitTarget = VisitTargetAddress & VisitTargetValue

/** The dialog that asks for confirmation or a small fixed set of values. */
export type ActionDialog = {
  title: string
  description?: string
}

/**
 * The fixed half of an action target ([[0155]], [[0156]]). The form is
 * complete: it owns the action address and the fixed fields that it submits.
 */
export type ActionTargetDefinition = {
  kind: 'action'
  form: FormNode
}

/** The form members that can differ for one action placement or table row. */
export type ActionFormValue = {
  target?: {
    args: string[]
  }
  initial?: Record<string, unknown>
  submit?: FormNode['submit']
}

/** The members of an action target that can differ per table row ([[0155]]). */
export type ActionTargetValue = TargetPresentation &
  ActionPresentation &
  (
    | { disabled: true; dialog?: never; form?: never }
    | { disabled?: false; dialog?: ActionDialog; form?: ActionFormValue }
  )

/** A complete action target outside a record collection ([[0156]]). */
export type ActionTarget = TargetPresentation &
  ActionPresentation &
  (
    | { kind: 'action'; disabled: true; form?: never; dialog?: never }
    | { kind: 'action'; disabled?: false; form: FormNode; dialog?: ActionDialog }
  )

/**
 * The fixed half of an href target ([[0128]]): outside the application,
 * so there is nothing fixed but the kind.
 */
export type HrefTargetAddress = {
  kind: 'href'
}

/** The members of an href target that may differ per record ([[0129]]). */
export type HrefTargetValue = {
  url?: string
  text?: string
  icon?: string
  tooltip?: string
}

/** An href target: the protocol node ([[0128]]), read as a link target's is. */
export type HrefTarget = HrefTargetAddress & Partial<HrefTargetValue>

/**
 * One member of a node's `targets` registry ([[0155]]). The values on
 * the records reference a member by index — the registry is the one
 * dispatch point, so no value carries an address inline.
 */
export type TargetDefinition =
  LinkTargetAddress | VisitTargetAddress | ActionTargetDefinition | HrefTargetAddress

/** A complete target outside a record collection. */
export type Target = VisitTarget | ActionTarget | HrefTarget

/**
 * The per-record half of any target kind ([[0129]]). Where a record
 * carries one — in `$actions` or `$click` — the `target` index into the
 * node's registry rides beside it.
 */
export type TargetValue = VisitTargetValue | ActionTargetValue | HrefTargetValue

/**
 * A lookup target for an input ([[0099]], [[0154]]): the lookup it asks and
 * the args for the lookup's params. `args` has one entry for each param the
 * lookup declares, in param order. A path is read on the same record as the
 * input, in current form data; a value is sent as it is.
 *
 * The target does not know which control uses it or what the control reads
 * from the answer. The input variant that holds it does ([[0154]]).
 */
export type LookupTarget = {
  kind: 'lookup'
  resource: string
  name: string
  args?: ConditionOperand[]
}

/** The action address carried by a form. */
export type FormActionAddress = {
  resource: string
  action: string
  args?: string[]
}

/** A redirect target for a Backlit view or an external URL. */
export type RedirectTarget =
  { kind: 'view'; resource: string; view: string; args?: string[] } | { kind: 'url'; url: string }
