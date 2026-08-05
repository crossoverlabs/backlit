/*
 * THROWAWAY PROTOTYPE.
 *
 * Path reading, condition evaluation and projection — the three pieces of
 * client machinery the design needs and does not currently have anywhere.
 */

import type { Condition } from '../protocol.ts'

export function readPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, part) => {
    if (value === null || typeof value !== 'object') return undefined
    return (value as Record<string, unknown>)[part]
  }, source)
}

function writePath(target: Record<string, unknown>, path: string, value: unknown) {
  const parts = path.split('.')
  const last = parts.pop()!

  let cursor = target
  for (const part of parts) {
    const next = cursor[part]
    if (next === null || typeof next !== 'object') {
      cursor[part] = {}
    }
    cursor = cursor[part] as Record<string, unknown>
  }

  cursor[last] = value
}

/**
 * Brings a value read out of the DOM up to the type the condition is written in.
 *
 * The DOM has no types — every value out of `FormData` is a string, so `true`
 * arrives as `"true"` and `3` as `"3"`. This is the shortcut version, reading the
 * wanted type off the expected value. It is not the real answer: the real answer
 * is to coerce by the field's declared kind, which is a thing Backlit already has
 * a registry for, and it has to happen on the server side of the wire too.
 */
function coerceLike(actual: unknown, expected: unknown): unknown {
  if (typeof actual !== 'string') return actual

  const wanted = Array.isArray(expected) ? typeof expected[0] : typeof expected
  if (wanted === 'boolean') return actual === 'true'
  if (wanted === 'number') return Number(actual)
  return actual
}

/**
 * Evaluates a reveal condition. The record is an AND. An array value is
 * "one of", `null` is "just be truthy", anything else is equality.
 */
export function isRevealed(
  draft: unknown,
  condition: Condition | undefined,
  negated: boolean | undefined
): boolean {
  if (!condition) return true

  const met = Object.entries(condition).every(([path, expected]) => {
    const actual = coerceLike(readPath(draft, path), expected)
    if (expected === null) return Boolean(actual)
    if (Array.isArray(expected)) return expected.includes(actual)
    return actual === expected
  })

  return negated ? !met : met
}

/**
 * Nests a flat path-keyed map — `{ 'shipTo.country': 'US' }` — into the shape the
 * server declared its needs against: `{ shipTo: { country: 'US' } }`.
 *
 * Needed because a per-path subscription hands back values keyed by the literal
 * path, and a dotted key is not the same thing as a nested one. They coincide for
 * single-segment paths, which is exactly why a bug here hides until the first
 * nested need.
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
