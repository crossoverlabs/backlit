/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneNode } from './zone.ts'
import type { Field } from './fields/main.ts'
import type { VisitTarget } from './targets.ts'
import type { Block } from './blocks/main.ts'

/**
 * Where the page sits, carried whole by the view that draws it ([[0184]]).
 *
 * It is a location trail and not a history trail: the same address draws the
 * same trail, whether the person walked to it or opened a link.
 *
 * The two halves have two types because they are two different things. An
 * ancestor is an address with a label, and the renderer never asks it for more.
 * The record is the page's own record, drawn through its own fields, so an
 * invoice names itself with its number and its status badge rather than with a
 * string the author had to build.
 */
export type ViewBreadcrumb = {
  /**
   * The trail above this page, in reading order. It is required and may be
   * empty: an empty list beside a record is a header that names the record and
   * shows no trail.
   *
   * `mode` and `primary` are inert here. A crumb always opens a page, and a
   * crumb has no weight, so the renderer reads neither.
   */
  ancestors: VisitTarget[]
  /**
   * The page's own record. It holds the same pair of members a datalist holds,
   * so every field primitive, variant and link behaves the way it does
   * everywhere else — including `link`, which is how a field in a crumb
   * navigates, and the enum's `badge` variant, which is how a status draws as a
   * badge.
   *
   * There is no role selection. A role is `display` or `input`, and a crumb
   * only ever displays.
   *
   * A view without a record leaves this off, and the header names the page with
   * `title` instead.
   */
  record?: {
    /** The fields to show, in the order they are drawn. */
    fields: Field[]
    /** The record itself, keyed by field name. */
    data: Record<string, unknown>
  }
}

export type ViewNode = {
  kind: 'view'
  /**
   * The view's own address, carried whole: every addressable node describes
   * itself on the wire, symmetric with the zone. `args` is the values the
   * view was addressed with, in declared order ([[0094]], [[0098]]); a view
   * without params carries none.
   */
  resource: string
  name: string
  args?: string[]
  /**
   * The view's title and the description under it ([[0051]]) — both optional,
   * authored on the view, independent of the navigation label ([[0037]]); a
   * view that sets neither renders bare.
   */
  title?: string
  description?: string
  /**
   * Where the page sits ([[0184]]). The header draws the ancestors, and then
   * the record's fields when there is a record and `title` when there is not,
   * so the title is never drawn twice and the page is never left unnamed.
   */
  breadcrumb?: ViewBreadcrumb
  /**
   * The view is the root zone ([[0021]]): its content comes from its own
   * resolver, and it admits a zone anywhere a block may stand ([[0061]]).
   */
  slots: {
    content: (Block | ZoneNode)[]
  }
}
