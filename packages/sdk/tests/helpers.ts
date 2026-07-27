/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block, Field, ZoneNode } from '@backlit/contract'
import type { Defect, OnDefect } from '../src/types.ts'

/**
 * Narrows a node taken from a content slot to one kind, throwing when it is
 * another. A slot holds a union now that a view carries more than tables, so a
 * spec asserting on a table's data has to say which node it means.
 *
 * It covers the boundary as well as the blocks, because a slot admits one
 * ([[0061]]) — `nodeOfKind(content[0], 'zone')` is how a spec reaches into one.
 */
export function nodeOfKind<Kind extends (Block | ZoneNode)['kind']>(
  node: Block | ZoneNode | undefined,
  kind: Kind
): Extract<Block | ZoneNode, { kind: Kind }> {
  if (node?.kind !== kind) {
    throw new Error(`Expected a "${kind}" node, got "${node?.kind ?? 'nothing'}"`)
  }

  return node as Extract<Block | ZoneNode, { kind: Kind }>
}

/**
 * A sample enum vocabulary, reused across field, remapper and table specs.
 */
export const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'user', label: 'User' },
]

/**
 * A sample relation target for `ref`/`has` fields.
 */
export const ORG_TARGET = {
  resource: 'orgs',
  displayKey: 'name',
  linkIdentifier: 'id',
}

/**
 * Collects the defects a table reports, so a spec can assert on them after the
 * node is emitted rather than watching the console.
 */
export function captureDefects() {
  const defects: Defect[] = []
  const reporter = (defect: Defect) => {
    defects.push(defect)
  }
  return { defects, reporter }
}

/**
 * Calls a single remapper method with a capturing `onDefect`, returning both the
 * coerced value and the defect reason (if any) so a spec can assert on each.
 */
export function remap<F extends Field>(
  method: (value: unknown, field: F, onDefect: OnDefect) => unknown,
  value: unknown,
  field: F
) {
  let reason: string | undefined
  const result = method(value, field, (message) => {
    reason = message
    return undefined
  })
  return { result, reason }
}

/**
 * Runs `fn` with `console.warn` replaced, returning every message it received.
 */
export function captureConsoleWarn(fn: () => void) {
  const original = console.warn
  const messages: string[] = []
  console.warn = (...args: unknown[]) => {
    messages.push(args.join(' '))
  }
  try {
    fn()
  } finally {
    console.warn = original
  }
  return messages
}
