/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Block, Field, ZoneNode } from '@backlit/contract'
import type { Defect, OnDefect } from '../src/types.ts'
import { defineResource } from '../src/resource.ts'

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
 * A sample relation target for `ref`/`has` fields, as one is authored: the row
 * view the relation leads to, and what to read off the related record. It holds
 * a real view because that is what a relation now takes ([[0093]]) — only a row
 * view compiles here.
 */
export const ORG_TARGET = {
  linkTo: defineResource('orgs', []).rowView('detail', () => []),
  displayKey: 'name',
  linkIdentifier: 'id',
}

/** The same target as it travels on a node: the view flattened to what it names. */
export const ORG_TARGET_NODE = {
  resource: 'orgs',
  view: 'detail',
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
 * A minimal standard schema for specs. The input type is declared by the
 * caller and, unless a `validate` is given, trusted at runtime — which is all
 * a spec about the authoring layer needs, since the binding it exercises is
 * compile-time only ([[0083]]). Pass a `validate` to exercise the runtime
 * path: issues, transforms, or both.
 */
export function stubSchema<Input extends Record<string, unknown>>(
  validate?: (value: unknown) => StandardSchemaV1.Result<Input>
): StandardSchemaV1<Input, Input> {
  return {
    '~standard': {
      version: 1,
      vendor: 'backlit.specs',
      validate: validate ?? ((value) => ({ value: value as Input })),
    },
  }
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
