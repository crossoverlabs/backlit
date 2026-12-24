/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RawStateRecord, RawStateValue } from '@usebacklit/protocol'
import { parse as parseQuery } from 'picoquery'

/**
 * Property names stripped at every level to prevent prototype pollution.
 */
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * Shared `picoquery` options matching Backlit’s bracket-nested, repeated-key
 * query format. `allowSparseArrays` preserves all-digit embed IDs such as
 * `e[1234567890][page]=3` that `picoquery` stores on an array under `e`.
 */
const PICOQUERY_OPTIONS = {
  nesting: true,
  nestingSyntax: 'index',
  arrayRepeat: true,
  arrayRepeatSyntax: 'repeat',
  allowSparseArrays: true,
} as const

/**
 * Matches each parameter key segment (up to `=`, excluding parameter values).
 */
const QUERY_KEY_SEGMENT = /(?:^|&)[^&=]*/g

/**
 * Matches percent-encoded opening brackets (`%5B` / `%5b`) in parameter keys.
 */
const ENCODED_OPEN_BRACKET = /%5b/gi

/**
 * Matches percent-encoded closing brackets (`%5D` / `%5d`) in parameter keys.
 */
const ENCODED_CLOSE_BRACKET = /%5d/gi

/**
 * Internal parser that delegates HTTP query string parsing to `picoquery` and
 * extracts sanitized, null-prototype `v[...]` view state and `e[embedId][...]`
 * embed state records.
 */
// beacon-allow server-code-placement: "The class that needs the step keeps it by default" — keeping internal URL state query parsing in src/state/main.ts keeps picoquery configuration and null-prototype sanitization isolated from HttpKernel’s HTTP lifecycle methods.
// beacon-allow server-package-design: "Write a debug log when the code skips an input or refuses a change of state" — per-request URL query sanitization stays silent on the hot path to avoid noisy debug output on foreign or malformed query strings.
export class StateQueryParser {
  /**
   * Parse a query string (with or without a leading `?`) into null-prototype
   * `viewState` (`v[...]`) and `embedStates` (`e[embedId][...]`) records.
   *
   * @param query - Raw HTTP query string, such as `url.search`
   *
   * @example
   * ```ts
   * const { viewState, embedStates } = stateQueryParser.parse('?v[page]=2&e[totals][sort]=asc')
   * ```
   */
  parse(query: string): {
    viewState: RawStateRecord
    embedStates: Record<string, RawStateRecord>
  } {
    const raw = query.startsWith('?') ? query.slice(1) : query

    /**
     * Return empty null-prototype records for an empty query string.
     */
    if (raw === '') {
      return {
        viewState: Object.create(null) as RawStateRecord,
        embedStates: Object.create(null) as Record<string, RawStateRecord>,
      }
    }

    const normalized = raw.replace(QUERY_KEY_SEGMENT, (key) =>
      key.replace(ENCODED_OPEN_BRACKET, '[').replace(ENCODED_CLOSE_BRACKET, ']')
    )
    const parsed = parseQuery(normalized, PICOQUERY_OPTIONS)
    const viewState = this.#isPlainRecord(parsed.v)
      ? this.#sanitizeRecord(parsed.v)
      : (Object.create(null) as RawStateRecord)
    const embedStates = this.#extractEmbedStates(parsed.e)

    return { viewState, embedStates }
  }

  /**
   * Extract valid per-embed state records from the parsed `e` namespace into a
   * null-prototype object keyed by embed ID.
   */
  #extractEmbedStates(rawEmbeds: unknown): Record<string, RawStateRecord> {
    const embedStates = Object.create(null) as Record<string, RawStateRecord>

    const isEmbedsObject = typeof rawEmbeds === 'object' && rawEmbeds !== null

    /**
     * Ignore absent or scalar root values under `e`.
     */
    if (!isEmbedsObject) {
      return embedStates
    }

    Object.entries(rawEmbeds).forEach(([embedId, rawEmbedState]) => {
      const isInvalidEntry =
        embedId === '' || FORBIDDEN_KEYS.has(embedId) || !this.#isPlainRecord(rawEmbedState)

      /**
       * Skip empty/forbidden embed IDs and non-object values under `e[embedId]`.
       */
      if (isInvalidEntry) {
        return
      }

      const embedState = this.#sanitizeRecord(rawEmbedState)
      if (Object.keys(embedState).length > 0) {
        embedStates[embedId] = embedState
      }
    })

    return embedStates
  }

  /**
   * Recursively copy a parsed object into a null-prototype `RawStateRecord`,
   * stripping `__proto__`, `constructor`, and `prototype`.
   */
  #sanitizeRecord(source: Record<PropertyKey, unknown>): RawStateRecord {
    const clean = Object.create(null) as RawStateRecord

    Object.entries(source).forEach(([key, value]) => {
      /**
       * Strip prototype-pollution keys at every level.
       */
      if (FORBIDDEN_KEYS.has(key)) {
        return
      }

      const sanitized = this.#sanitizeValue(value)
      if (sanitized !== undefined) {
        clean[key] = sanitized
      }
    })

    return clean
  }

  /**
   * Sanitize one parsed value into a valid `RawStateValue`.
   */
  #sanitizeValue(value: unknown): RawStateValue | undefined {
    /**
     * Preserve string values directly.
     */
    if (typeof value === 'string') {
      return value
    }

    /**
     * Keep only string entries from repeated-key arrays, unwrapping
     * `Object.prototype` method collisions produced on nested plain objects.
     */
    if (Array.isArray(value)) {
      const strings = Object.values(value).filter(
        (item): item is string => typeof item === 'string'
      )
      return strings.length > 0
        ? typeof value[0] === 'function' && strings.length === 1
          ? strings[0]
          : strings
        : undefined
    }

    /**
     * Recurse into nested objects.
     */
    if (this.#isPlainRecord(value)) {
      const nested = this.#sanitizeRecord(value)
      return Object.keys(nested).length > 0 ? nested : undefined
    }

    return undefined
  }

  /**
   * Return whether a value is a non-null, non-array object.
   */
  #isPlainRecord(value: unknown): value is Record<PropertyKey, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
  }
}

/**
 * Shared internal state query parser used by `HttpKernel`.
 */
export const stateQueryParser = new StateQueryParser()
