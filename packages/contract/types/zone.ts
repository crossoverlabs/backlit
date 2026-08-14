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
 * A boundary around content rather than content itself ([[0055]]). It is the
 * unit of independent refresh ([[0021]]), and it carries a stable, author-given
 * name — never a URL or a route ([[0004]]), which the host builds from that
 * name ([[0023]]).
 *
 * Its identity is on the wire for one reason ([[0061]]): a partial is one
 * zone's content, and the client needs a marker in the whole-view payload to
 * know which region that content replaces. The same marker scopes the controls
 * inside it.
 *
 * The identity is the whole address, not just `name`. A zone name is unique
 * only within its view, so `resource`, `view` and `args` are what make it
 * addressable — and a partial is a bare zone node with no view wrapper around
 * it, so it must describe itself or it cannot be refetched at all. This is
 * [[0004]] as written: the node carries identity and the host builds the
 * address from it.
 *
 * State is not on the wire. The URL is the single source of truth for that
 * ([[0023]]), and a copy in the response would be read by nothing.
 *
 * The node is plain. A zone is typed by what it produces ([[0060]]), but that
 * typing is the SDK's: `ZoneBuilder<Produces>` refuses a table-producing zone at
 * a `Widget[]` call site before a node exists, and the wire does not restate a
 * guarantee the producer already made — it could not enforce it anyway, since a
 * renderer parses JSON and holds no type parameter.
 *
 * `content` is `Block[]` rather than a slot that admits a zone, and that is the
 * whole of [[0056]]'s no-zone-in-a-zone invariant: a zone's content comes from
 * its own resolver, a `ZoneNode` is not a `Block` — it is deliberately absent
 * from the `Blocks` registry — so nothing zone-shaped fits inside one.
 */
export type ZoneNode = {
  kind: 'zone'
  /** Stable and author-given, unique within its view ([[0021]]). */
  name: string
  /** The resource the view belongs to, the first part of the address. */
  resource: string
  /** The name of the view this zone sits in, not the zone's own. */
  view: string
  /**
   * The args the view was addressed with, in declared order — the address
   * tail ([[0094]], [[0098]]). Param names never cross the wire; they live in
   * the declaration, and the client forwards the args without interpreting
   * them.
   *
   * They travel for the same reason `resource` and `view` do: a partial is a
   * bare zone node, and a zone that cannot say which args it was resolved
   * under cannot be refetched — the second request would resolve against a
   * different record, or none. A zone in a view without params carries none.
   */
  args?: string[]
  slots: {
    content: Block[]
  }
}
