/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import type { RawStateRecord, RawStateValue } from '@usebacklit/protocol'
import { parse as parseQuery } from 'picoquery'

import debug from '../debug.ts'
import type { ParsedUrlState, StateQueryParserOptions } from '../types.ts'

/**
 * Default maximum nesting depth permitted within `v[...]` and each
 * `e[embedId][...]` state record.
 */
const DEFAULT_MAX_DEPTH = 8

/**
 * Property names stripped at every level to prevent prototype pollution.
 */
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * Shared `picoquery` options matching Backlit’s bracket-nested, repeated-key
 * query format. `allowSparseArrays` keeps all-digit hashed embed IDs such as
 * `e[1234567890][page]=3` intact when `picoquery` stores them on an array under
 * `e`.
 */
const PICOQUERY_OPTIONS = {
  nesting: true,
  nestingSyntax: 'index',
  arrayRepeat: true,
  arrayRepeatSyntax: 'repeat',
  allowSparseArrays: true,
} as const

/**
 * Matches any percent-encoded bracket (`%5B` or `%5D`, case-insensitive).
 */
const ENCODED_BRACKET = /%5[bd]/i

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
 * Parses HTTP query strings into sanitized, null-prototype `v[...]` view state
 * and `e[embedId][...]` embed state records using `picoquery`.
 *
 * Foreign host query parameters, scalar root values under `v` or `e`,
 * prototype-pollution keys (`__proto__`, `constructor`, `prototype`), and
 * bracket paths deeper than `maxDepth` (default `8`) are ignored.
 *
 * @example
 * ```ts
 * const { viewState, embedStates } = stateQueryParser.parse(
 *   '?v[page]=2&v[status]=paid&v[status]=open&e[totals][currency]=USD'
 * )
 * ```
 */
// beacon-allow server-package-design: "Ship test factories when a consumer imports a class of the package to build on it, and uses that class in its own tests" — StateQueryParser is a stateless query parser with a default maxDepth and shared singleton (`stateQueryParser`), matching ResponseBuilder and EmbedId.
export class StateQueryParser {
  /**
   * Maximum nesting depth allowed within `v[...]` and each `e[embedId][...]`
   * state record.
   */
  #maxDepth: number

  /**
   * @param options - Optional parser limits such as `maxDepth`
   *
   * @example
   * ```ts
   * const parser = new StateQueryParser({ maxDepth: 8 })
   * ```
   */
  constructor(options: StateQueryParserOptions = {}) {
    const maxDepth = options.maxDepth ?? DEFAULT_MAX_DEPTH
    const isValidMaxDepth = Number.isInteger(maxDepth) && maxDepth >= 1

    /**
     * Require a positive integer depth limit so callers catch invalid config early.
     */
    if (!isValidMaxDepth) {
      throw new InvalidArgumentsException(
        'Invalid state query parser config. Option "maxDepth" must be a positive integer'
      )
    }

    this.#maxDepth = maxDepth
    debug('created state query parser with maxDepth %d', this.#maxDepth)
  }

  /**
   * Parse a query string (with or without a leading `?`) into null-prototype
   * `viewState` (`v[...]`) and `embedStates` (`e[embedId][...]`) records.
   *
   * @param query - Raw HTTP query string, such as `url.search`
   *
   * @example
   * ```ts
   * const parsed = stateQueryParser.parse('?v[page]=2&e[totals][sort]=asc')
   * ```
   */
  parse(query: string): ParsedUrlState {
    const queryWithoutQuestionMark = query.startsWith('?') ? query.slice(1) : query

    /**
     * Return empty null-prototype records for an empty query string.
     */
    if (queryWithoutQuestionMark === '') {
      return {
        viewState: Object.create(null) as RawStateRecord,
        embedStates: Object.create(null) as Record<string, RawStateRecord>,
      }
    }

    const normalizedQuery = this.#normalizeBracketKeys(queryWithoutQuestionMark)
    const parsed = parseQuery(normalizedQuery, PICOQUERY_OPTIONS)
    const viewState = this.#extractViewState(parsed.v)
    const embedStates = this.#extractEmbedStates(parsed.e)

    if (debug.enabled) {
      debug(
        'parsed URL state (%d view keys, %d embed states)',
        Object.keys(viewState).length,
        Object.keys(embedStates).length
      )
    }

    return { viewState, embedStates }
  }

  /**
   * Decode percent-encoded brackets (`%5B` / `%5D`) in parameter keys only so
   * `picoquery` parses literal and percent-encoded bracket paths identically
   * without double-decoding parameter values.
   */
  #normalizeBracketKeys(query: string): string {
    /**
     * Skip key normalization when no percent-encoded brackets appear in the query.
     */
    if (!ENCODED_BRACKET.test(query)) {
      return query
    }

    return query.replace(QUERY_KEY_SEGMENT, (key) =>
      key.replace(ENCODED_OPEN_BRACKET, '[').replace(ENCODED_CLOSE_BRACKET, ']')
    )
  }

  /**
   * Validate and sanitize the `v` root namespace into a null-prototype
   * `RawStateRecord`, ignoring absent, scalar, or array root values.
   */
  #extractViewState(rawView: unknown): RawStateRecord {
    /**
     * Return an empty record when the query contains no `v` namespace.
     */
    if (rawView === undefined) {
      return Object.create(null) as RawStateRecord
    }

    const isPlainRecord = typeof rawView === 'object' && rawView !== null && !Array.isArray(rawView)

    /**
     * Ignore scalar or array root values under `v`.
     */
    if (!isPlainRecord) {
      debug('ignoring non-object root "v" state value')
      return Object.create(null) as RawStateRecord
    }

    return this.#sanitizeRecord(rawView as Record<PropertyKey, unknown>, 0)
  }

  /**
   * Validate and sanitize the `e` root namespace into a null-prototype map of
   * embed ID to `RawStateRecord`, ignoring absent, scalar, or non-object embed
   * entries.
   */
  #extractEmbedStates(rawEmbeds: unknown): Record<string, RawStateRecord> {
    const embedStates = Object.create(null) as Record<string, RawStateRecord>

    /**
     * Return an empty map when the query contains no `e` namespace.
     */
    if (rawEmbeds === undefined) {
      return embedStates
    }

    const isEmbedContainer = typeof rawEmbeds === 'object' && rawEmbeds !== null

    /**
     * Ignore scalar root values under `e`.
     */
    if (!isEmbedContainer) {
      debug('ignoring non-object root "e" state value')
      return embedStates
    }

    Object.entries(rawEmbeds).forEach(([embedId, rawEmbedState]) => {
      const isInvalidEmbedId = embedId === '' || FORBIDDEN_KEYS.has(embedId)

      /**
       * Drop empty or prototype-polluting embed IDs.
       */
      if (isInvalidEmbedId) {
        debug('ignoring embed state key with empty or forbidden embed ID')
        return
      }

      const isPlainRecord =
        typeof rawEmbedState === 'object' && rawEmbedState !== null && !Array.isArray(rawEmbedState)

      /**
       * Ignore scalar or array values directly under `e[embedId]`.
       */
      if (!isPlainRecord) {
        debug('ignoring non-object embed state value')
        return
      }

      const embedState = this.#sanitizeRecord(rawEmbedState as Record<PropertyKey, unknown>, 0)

      /**
       * Omit embeds whose entries were all discarded during sanitization.
       */
      if (Object.keys(embedState).length === 0) {
        debug('omitting embed state with no valid entries after sanitization')
        return
      }

      embedStates[embedId] = embedState
    })

    return embedStates
  }

  /**
   * Recursively copy a parsed object into a null-prototype `RawStateRecord`,
   * stripping forbidden keys and enforcing `#maxDepth`.
   */
  #sanitizeRecord(source: Record<PropertyKey, unknown>, depth: number): RawStateRecord {
    const clean = Object.create(null) as RawStateRecord

    /**
     * Stop descending once the maximum nesting depth is reached.
     */
    if (depth >= this.#maxDepth) {
      debug('truncating parsed state record at maxDepth %d', this.#maxDepth)
      return clean
    }

    Object.entries(source).forEach(([key, value]) => {
      /**
       * Strip prototype-pollution keys as defense in depth.
       */
      if (FORBIDDEN_KEYS.has(key)) {
        debug('dropping forbidden key during state sanitization')
        return
      }

      const sanitized = this.#sanitizeValue(value, depth + 1)
      if (sanitized !== undefined) {
        clean[key] = sanitized
      }
    })

    return clean
  }

  /**
   * Sanitize one leaf or nested value into a valid `RawStateValue`, returning
   * `undefined` when the value cannot be represented or exceeds `#maxDepth`.
   */
  #sanitizeValue(value: unknown, depth: number): RawStateValue | undefined {
    /**
     * Preserve string leaves directly.
     */
    if (typeof value === 'string') {
      return value
    }

    /**
     * Sanitize repeated-key arrays to `string | string[]`.
     */
    if (Array.isArray(value)) {
      return this.#sanitizeArray(value)
    }

    const canDescend = typeof value === 'object' && value !== null && depth < this.#maxDepth

    /**
     * Recurse into nested objects while below the maximum nesting depth.
     */
    if (canDescend) {
      const nested = this.#sanitizeRecord(value as Record<PropertyKey, unknown>, depth)
      return Object.keys(nested).length > 0 ? nested : undefined
    }

    debug('dropping unsupported or over-deep value during state sanitization')
    return undefined
  }

  /**
   * Sanitize an array returned by `picoquery` to `string | string[]`, dropping
   * non-string entries and unwrapping `Object.prototype` function collisions on
   * nested plain objects. Uses `Object.values` so sparse arrays stay O(present
   * entries).
   */
  #sanitizeArray(values: readonly unknown[]): RawStateValue | undefined {
    const entries = Object.values(values)
    const hasPrototypeCollision = typeof values[0] === 'function'
    const strings = entries.filter((item): item is string => typeof item === 'string')

    /**
     * Drop arrays that contain no representable string entries.
     */
    if (strings.length === 0) {
      debug('dropping non-string array entry during state sanitization')
      return undefined
    }

    /**
     * Unwrap a single string that `picoquery` paired with an inherited
     * `Object.prototype` method on a nested plain object.
     */
    const isSingleUnwrappedValue = hasPrototypeCollision && strings.length === 1
    if (isSingleUnwrappedValue) {
      debug('unwrapping Object.prototype method collision during state sanitization')
      return strings[0]
    }

    const expectedStringCount = hasPrototypeCollision ? entries.length - 1 : entries.length
    const hasDroppedNonStringEntries = strings.length < expectedStringCount
    if (hasDroppedNonStringEntries) {
      debug('dropping non-string array entry during state sanitization')
    }

    return strings
  }
}

/**
 * Shared Foundation state query parser configured with the default nesting
 * depth limit (`8`).
 */
export const stateQueryParser = new StateQueryParser()
