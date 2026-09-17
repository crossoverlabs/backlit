/*
 * THROWAWAY PROTOTYPE.
 *
 * Path reading, condition evaluation and submit projection — the client
 * machinery the design needs and does not currently have anywhere.
 *
 * The old `coerceLike` shim is gone: the RHF renderer registers numbers with
 * `valueAsNumber` and booleans as checkboxes, so the draft already holds
 * wire-shape values and conditions compare like against like. That is the rule
 * the real client inherits: conditions compare wire-shape values, and the SDK
 * converts condition literals through the field remappers at emit.
 */

import type { Comparison, Condition, Field, FormContent } from '../protocol.ts'

export function readPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, part) => {
    if (value === null || typeof value !== 'object') return undefined
    return (value as Record<string, unknown>)[part]
  }, source)
}

/** Creates arrays for numeric segments, so `lines.0.qty` builds a real array. */
function writePath(target: Record<string, unknown>, path: string, value: unknown) {
  const parts = path.split('.')
  const last = parts.pop()!

  let cursor: Record<string, unknown> = target
  for (const [index, part] of parts.entries()) {
    const next = cursor[part]
    if (next === null || typeof next !== 'object') {
      const following = parts[index + 1] ?? last
      cursor[part] = /^\d+$/.test(following) ? [] : {}
    }
    cursor = cursor[part] as Record<string, unknown>
  }

  cursor[last] = value
}

// ---------------------------------------------------------------------------
// Conditions
// ---------------------------------------------------------------------------

function isComparison(condition: Condition): condition is Comparison {
  return 'path' in condition
}

function compare(op: string, left: unknown, right: unknown): boolean {
  switch (op) {
    case 'eq':
      return left === right
    case 'neq':
      return left !== right
    case 'in':
      return Array.isArray(right) && right.includes(left)
    case 'notIn':
      return Array.isArray(right) && !right.includes(left)
    case 'gt':
      return (left as never) > (right as never)
    case 'gte':
      return (left as never) >= (right as never)
    case 'lt':
      return (left as never) < (right as never)
    case 'lte':
      return (left as never) <= (right as never)
    default:
      return false
  }
}

/**
 * Evaluates a condition against the draft. Pure: values in, boolean out —
 * nothing about visibility of the values' owners feeds back in, which is the
 * "hidden values still evaluate" rule.
 *
 * `scope` prefixes every path, which is how a condition inside a repeater row
 * reads against the row.
 */
export function isMet(condition: Condition, draft: unknown, scope?: string): boolean {
  const at = (path: string) => readPath(draft, scope ? `${scope}.${path}` : path)

  if (isComparison(condition)) {
    const left = at(condition.path)
    if (condition.op === 'truthy') return Boolean(left)
    const right = 'ref' in condition ? at(condition.ref) : condition.value
    return compare(condition.op, left, right)
  }

  if ('all' in condition) return condition.all.every((inner) => isMet(inner, draft, scope))
  if ('any' in condition) return condition.any.some((inner) => isMet(inner, draft, scope))
  if ('not' in condition) return !isMet(condition.not, draft, scope)

  const rows = at(condition.some.path)
  if (!Array.isArray(rows)) return false
  // Each row is the root for the inner condition — same rule a repeater uses.
  return rows.some((row) => isMet(condition.some.where, row))
}

/** The draft paths a condition reads, for subscribing to exactly those. */
export function collectPaths(condition: Condition, scope?: string): string[] {
  const prefixed = (path: string) => (scope ? `${scope}.${path}` : path)

  if (isComparison(condition)) {
    return 'ref' in condition
      ? [prefixed(condition.path), prefixed(condition.ref)]
      : [prefixed(condition.path)]
  }

  if ('all' in condition) return condition.all.flatMap((inner) => collectPaths(inner, scope))
  if ('any' in condition) return condition.any.flatMap((inner) => collectPaths(inner, scope))
  if ('not' in condition) return collectPaths(condition.not, scope)

  // Watching the array itself sees every row edit, add and remove.
  return [prefixed(condition.some.path)]
}

// ---------------------------------------------------------------------------
// The visible data
// ---------------------------------------------------------------------------

/**
 * The field paths the tree currently shows and the subset it lets the user
 * edit, judged against `bag` — the value set conditions read. `draft` is
 * consulted only for repeater row counts, which exist whether or not a row's
 * values are visible.
 */
function collectFieldStates(
  blocks: FormContent[],
  bag: Record<string, unknown>,
  draft: Record<string, unknown>
): { visible: Set<string>; enabled: Set<string> } {
  const visible = new Set<string>()
  const enabled = new Set<string>()

  const passes = (owner: { reveal?: Condition; enable?: Condition }, scope?: string) => ({
    shown: owner.reveal === undefined || isMet(owner.reveal, bag, scope),
    usable: owner.enable === undefined || isMet(owner.enable, bag, scope),
  })

  const takeFields = (fields: Field[], prefix: string, scope: string | undefined, usable: boolean) => {
    for (const field of fields) {
      const state = passes(field, scope)
      if (!state.shown) continue
      const path = prefix ? `${prefix}.${field.key}` : field.key
      visible.add(path)
      if (usable && state.usable) enabled.add(path)
    }
  }

  const walk = (list: FormContent[], usable: boolean) => {
    for (const block of list) {
      if (block.kind === 'form-submit' || block.kind === 'datalist') continue

      const state = passes(block)
      if (!state.shown) continue
      const blockUsable = usable && state.usable

      if (block.kind === 'section' || block.kind === 'panel' || block.kind === 'zone') {
        walk(block.slots.content, blockUsable)
      } else if (block.kind === 'form-fields') {
        takeFields(block.fields, '', undefined, blockUsable)
      } else if (block.kind === 'form-group') {
        takeFields(block.fields, block.key, undefined, blockUsable)
      } else {
        const rows = readPath(draft, block.key)
        const count = Array.isArray(rows) ? rows.length : 0
        for (let index = 0; index < count; index++) {
          const scope = `${block.key}.${index}`
          takeFields(block.fields, scope, scope, blockUsable)
        }
      }
    }
  }

  walk(blocks, true)
  return { visible, enabled }
}

function pick(draft: Record<string, unknown>, paths: Iterable<string>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const path of paths) {
    const value = readPath(draft, path)
    if (value !== undefined) writePath(out, path, value)
  }
  return out
}

/**
 * The one dataset conditions and submission both read: the draft masked to
 * the paths whose owners are visible. A concealed value has no logical
 * existence — it neither submits nor feeds a condition — and a draft key
 * with no owning field does not exist at all.
 *
 * Computed as a fixpoint: masking a value can hide further owners, so the
 * mask repeats until stable. The dependency graph is required to be acyclic
 * (the SDK checks at emit), which bounds the loop; the cap is a guard for a
 * cycle that slipped through.
 */
export function visibleData(
  blocks: FormContent[],
  draft: Record<string, unknown>
): Record<string, unknown> {
  let bag: Record<string, unknown> = draft
  for (let round = 0; round < 10; round++) {
    const { visible } = collectFieldStates(blocks, bag, draft)
    const masked = pick(draft, visible)
    if (JSON.stringify(masked) === JSON.stringify(bag)) return masked
    bag = masked
  }
  console.warn('[conditions] did not stabilize — a dependency cycle slipped past the emit check')
  return bag
}

/**
 * The payload submit sends: the visible data, minus what is disabled. The
 * disabled difference is the one asymmetry — a disabled value is on screen,
 * so conditions may read it, but it is not user input, so it does not travel.
 */
export function projectSubmittable(
  blocks: FormContent[],
  draft: Record<string, unknown>
): Record<string, unknown> {
  const bag = visibleData(blocks, draft)
  const { enabled } = collectFieldStates(blocks, bag, draft)
  return pick(draft, enabled)
}

/**
 * Nests a flat path-keyed map — `{ 'shipTo.country': 'US' }` — into the shape
 * the server declared its needs against: `{ shipTo: { country: 'US' } }`.
 */
export function nestPaths(flat: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [path, value] of Object.entries(flat)) {
    if (value !== undefined) writePath(out, path, value)
  }
  return out
}

/**
 * Builds the request body for a zone refresh: the declared paths, and nothing
 * else, nested so the server reads them the same way it declared them.
 */
export function project(draft: unknown, paths: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const path of paths) {
    const value = readPath(draft, path)
    if (value !== undefined) {
      writePath(out, path, value)
    }
  }
  return out
}
