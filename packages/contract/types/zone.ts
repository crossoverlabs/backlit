/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block } from './blocks/main.ts'

/**
 * The address of the endpoint that resolved a node ([[0208]]): a view, or a
 * zone that a request reached on its own. A control node carries it, so it
 * can say what it was resolved under. A view and a zone of one resource can
 * share a name, so `kind` says which one it is.
 */
export type EndpointAddress = {
  kind: 'view' | 'zone'
  /** The resource the endpoint belongs to, the first part of the address. */
  resource: string
  /** The endpoint's name, unique within its resource and kind. */
  name: string
  /** The args the endpoint was addressed with, in declared order ([[0094]]). */
  args?: string[]
}

/**
 * An independent refresh unit inside a page ([[0208]]). A resource defines a
 * zone, and a view or another zone embeds it, at any depth.
 *
 * The node carries two things. The address — `resource`, `name` and `args` —
 * is where the client requests the zone again, and a request goes to the zone
 * directly, never through a view. The `id` is the zone's namespace in the
 * page URL, and it is how a refresh response names the zone. By default the
 * id is the address joined with `_`; an author can give an explicit id that
 * replaces it. The client never builds an id. It reads the one on the node.
 *
 * State is not on the wire. The URL is the single source of truth for that
 * ([[0023]]), and a copy in the response would be read by nothing.
 *
 * The node is plain. A zone is typed by what it produces ([[0060]]), but that
 * typing is the SDK's, and the wire does not restate a guarantee the producer
 * already made.
 *
 * `content` admits a zone, because a zone can embed another zone.
 */
export type ZoneNode = {
  kind: 'zone'
  /** The zone's namespace in the page URL, unique within the page ([[0208]]). */
  id: string
  /** The resource that defines the zone, the first part of the address. */
  resource: string
  /** The zone's name, unique within its resource. */
  name: string
  /**
   * The args the zone was embedded with, in declared order — the address
   * tail ([[0094]]). Param names never cross the wire; the client forwards
   * the args without interpreting them. A zone without params carries none.
   */
  args?: string[]
  slots: {
    content: (Block | ZoneNode)[]
  }
}
