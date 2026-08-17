/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The surface a target opens in. Absent reads as `page`: the view replaces
 * the current one. `modal` and `drawer` open the view over the current one,
 * with its own URL — a fresh load of that URL renders it as a page.
 */
export type TargetMode = 'page' | 'modal' | 'drawer'

/** The fixed half of a link target: the view it leads to ([[0128]]). */
export type LinkTargetAddress = {
  kind: 'link'
  resource: string
  view: string
  mode?: TargetMode
}

/**
 * The members of a link target that may differ per record ([[0129]]).
 * `args` addresses the view's params in declared order; absent means the
 * view declares none.
 */
export type LinkTargetValue = {
  args?: unknown[]
  text?: string
  icon?: string
  tooltip?: string
}

/**
 * A link target: the protocol node ([[0128]]). A node's `targets`
 * registry holds one per distinct static half — the address plus every
 * member authored as one value for all records. The members that differ
 * per record ride the records as `TargetValue`s and merge in at render
 * ([[0129]]).
 */
export type LinkTarget = LinkTargetAddress & Partial<LinkTargetValue>

/** The fixed half of a submit target: the action it submits to ([[0128]]). */
export type SubmitTargetAddress = {
  kind: 'submit'
  resource: string
  action: string
}

/**
 * The members of a submit target that may differ per record ([[0129]]).
 * `args` addresses the action's params in declared order; absent means
 * the action declares none. `destructive` asks the renderer to confirm
 * before it submits.
 */
export type SubmitTargetValue = {
  args?: unknown[]
  text?: string
  icon?: string
  tooltip?: string
  destructive?: boolean
}

/** A submit target: the protocol node ([[0128]]), read as a link target's is. */
export type SubmitTarget = SubmitTargetAddress & Partial<SubmitTargetValue>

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
 * One member of a node's `targets` registry ([[0129]]). The values on
 * the records reference a member by index — the registry is the one
 * dispatch point, so no value carries an address inline.
 */
export type Target = LinkTarget | SubmitTarget | HrefTarget

/**
 * The per-record half of any target kind ([[0129]]). Where a record
 * carries one — in `$actions` or `$click` — the `target` index into the
 * node's registry rides beside it.
 */
export type TargetValue = LinkTargetValue | SubmitTargetValue | HrefTargetValue

/**
 * A lookup target for a relationship input: the lookup it asks, and the
 * field whose value denotes a taken record — the value the input holds
 * and the store keeps. The picker's rows render every field the lookup
 * declares, so nothing else rides here.
 *
 * `create` is where the picker offers to make the record it cannot find:
 * one complete link target ([[0128]]), ordinarily opening the related
 * resource's create view in a dialog over the form being filled.
 */
export type LookupTarget = {
  kind: 'lookup'
  resource: string
  name: string
  identity: string
  create?: LinkTarget
}

/** An action target for a form submission. */
export type ActionTarget = {
  resource: string
  action: string
  args?: string[]
}

/** A redirect target for a Backlit view or an external URL. */
export type RedirectTarget =
  { kind: 'view'; resource: string; view: string; args?: string[] } | { kind: 'url'; url: string }
