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
 * query format.
 */
const PICOQUERY_OPTIONS = {
  nesting: true,
  nestingSyntax: 'index',
  arrayRepeat: true,
  arrayRepeatSyntax: 'repeat',
} as const

/**
 * Matches percent-encoded opening brackets (`%5B` / `%5b`) in parameter keys.
 */
const ENCODED_OPEN_BRACKET = /%5b/gi

/**
 * Matches percent-encoded closing brackets (`%5D` / `%5d`) in parameter keys.
 */
const ENCODED_CLOSE_BRACKET = /%5d/gi

/**
 * Matches `+` characters in query keys decoded as spaces.
 */
const PLUS_CHARACTER = /\+/g

/**
 * Partitioned query pairs ready to hand to `picoquery` per namespace.
 */
type PartitionedPairs = {
  /** Query pairs belonging to `v[...]`, with the `v` prefix unwrapped. */
  viewPairs: string[]

  /** Query pairs belonging to each `e[embedId][...]`, keyed by embed ID. */
  embedPairs: Map<string, string[]>
}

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

    const { viewPairs, embedPairs } = this.#partitionPairs(queryWithoutQuestionMark)
    const viewState = this.#parseNamespace(viewPairs)
    const embedStates = this.#parseEmbedNamespaces(embedPairs)

    if (debug.enabled) {
      debug(
        'parsed URL state (%d view keys, %d embed slices)',
        Object.keys(viewState).length,
        Object.keys(embedStates).length
      )
    }

    return { viewState, embedStates }
  }

  /**
   * Split `&`-delimited query pairs, normalize `%5B`/`%5D` in keys only, drop
   * foreign, malformed, forbidden-key, or over-deep pairs, and route the
   * remaining pairs into view and per-embed buckets.
   */
  #partitionPairs(query: string): PartitionedPairs {
    const viewPairs: string[] = []
    const embedPairs = new Map<string, string[]>()

    query.split('&').forEach((pair) => {
      /**
       * Skip empty segments produced by leading, trailing, or repeated `&`.
       */
      if (pair === '') {
        return
      }

      const separatorIndex = pair.indexOf('=')
      const rawKey = separatorIndex === -1 ? pair : pair.slice(0, separatorIndex)
      const rawValue = separatorIndex === -1 ? undefined : pair.slice(separatorIndex + 1)

      const normalizedKey = rawKey
        .replace(ENCODED_OPEN_BRACKET, '[')
        .replace(ENCODED_CLOSE_BRACKET, ']')

      /**
       * Handle view namespace pairs (`v[...]`).
       */
      if (normalizedKey.startsWith('v[')) {
        this.#appendViewPair(viewPairs, normalizedKey, rawValue)
        return
      }

      /**
       * Log and skip scalar root keys under Backlit’s reserved `v` and `e` namespaces.
       */
      const isScalarRootStateKey = normalizedKey === 'v' || normalizedKey === 'e'
      if (isScalarRootStateKey) {
        debug('ignoring scalar root "%s" state key', normalizedKey)
        return
      }

      /**
       * Skip foreign host parameters outside `e[...]`.
       */
      if (!normalizedKey.startsWith('e[')) {
        return
      }

      const extracted = this.#extractEmbedInnerKey(normalizedKey)

      /**
       * Skip invalid, scalar, forbidden, or over-deep embed state pairs.
       */
      if (extracted === null) {
        return
      }

      const entry =
        rawValue === undefined ? extracted.innerKey : `${extracted.innerKey}=${rawValue}`
      const existing = embedPairs.get(extracted.embedId)

      /**
       * Append to the embed’s existing pair list when already seen.
       */
      if (existing !== undefined) {
        existing.push(entry)
        return
      }

      embedPairs.set(extracted.embedId, [entry])
    })

    return { viewPairs, embedPairs }
  }

  /**
   * Validate and append one unwrapped `v[...]` query pair to `viewPairs`.
   */
  #appendViewPair(viewPairs: string[], normalizedKey: string, rawValue: string | undefined): void {
    const innerKey = this.#extractViewInnerKey(normalizedKey)

    /**
     * Skip invalid, forbidden, or over-deep view state pairs.
     */
    if (innerKey === null) {
      return
    }

    viewPairs.push(rawValue === undefined ? innerKey : `${innerKey}=${rawValue}`)
  }

  /**
   * Unwrap a normalized `v[...]` key into a `picoquery` inner key after
   * enforcing bracket validity, depth limits, and forbidden key filtering.
   */
  #extractViewInnerKey(normalizedKey: string): string | null {
    const segments = this.#readBracketSegments(normalizedKey, 1)

    /**
     * Skip malformed or empty `v[...]` bracket keys.
     */
    const isEmptyOrMalformed = segments === null || segments.length === 0
    if (isEmptyOrMalformed) {
      debug('ignoring malformed view state key')
      return null
    }

    /**
     * Enforce the maximum nesting depth within the view state record.
     */
    if (segments.length > this.#maxDepth) {
      debug('ignoring view state key exceeding maxDepth %d', this.#maxDepth)
      return null
    }

    /**
     * Drop any path containing `__proto__`, `constructor`, or `prototype`.
     */
    if (this.#hasForbiddenSegment(segments)) {
      debug('ignoring view state key with forbidden prototype segment')
      return null
    }

    return this.#joinInnerKey(segments)
  }

  /**
   * Unwrap a normalized `e[embedId][...]` key into its decoded `embedId` and
   * `picoquery` inner key after enforcing bracket validity, depth limits, and
   * forbidden key filtering.
   */
  #extractEmbedInnerKey(normalizedKey: string): { embedId: string; innerKey: string } | null {
    const segments = this.#readBracketSegments(normalizedKey, 1)

    /**
     * Require an embed ID plus at least one state segment (ignoring malformed or scalar `e[id]=x`).
     */
    const isMalformedOrTooShort = segments === null || segments.length < 2
    if (isMalformedOrTooShort) {
      debug('ignoring malformed or scalar embed state key')
      return null
    }

    const [rawEmbedId, ...stateSegments] = segments

    /**
     * Narrow out a missing embed ID segment.
     */
    if (rawEmbedId === undefined) {
      debug('ignoring embed state key with missing embed ID')
      return null
    }

    /**
     * Enforce the maximum nesting depth within the embed’s state record.
     */
    if (stateSegments.length > this.#maxDepth) {
      debug('ignoring embed state key exceeding maxDepth %d', this.#maxDepth)
      return null
    }

    const embedId = this.#decodeKeySegment(rawEmbedId)
    const isInvalidEmbedId = embedId === '' || FORBIDDEN_KEYS.has(embedId)

    /**
     * Drop empty or prototype-polluting embed IDs.
     */
    if (isInvalidEmbedId) {
      debug('ignoring embed state key with empty or forbidden embed ID')
      return null
    }

    /**
     * Drop any state path containing `__proto__`, `constructor`, or `prototype`.
     */
    if (this.#hasForbiddenSegment(stateSegments)) {
      debug('ignoring embed state key with forbidden prototype segment')
      return null
    }

    return { embedId, innerKey: this.#joinInnerKey(stateSegments) }
  }

  /**
   * Read contiguous `[segment]` tokens starting at `startIndex`. Allows one
   * trailing empty `[]` marker after at least one non-empty segment so repeated
   * bracket-array syntax parses alongside repeated keys.
   */
  #readBracketSegments(key: string, startIndex: number): string[] | null {
    const segments: string[] = []
    let position = startIndex

    while (position < key.length) {
      /**
       * Reject trailing characters outside bracket tokens.
       */
      if (key[position] !== '[') {
        return null
      }

      const closeIndex = key.indexOf(']', position + 1)

      /**
       * Reject unclosed brackets.
       */
      if (closeIndex === -1) {
        return null
      }

      const segment = key.slice(position + 1, closeIndex)

      /**
       * Reject malformed nested opening brackets.
       */
      if (segment.includes('[')) {
        return null
      }

      const isTrailingEmptyBracket =
        segment === '' && closeIndex === key.length - 1 && segments.length > 0

      /**
       * Allow a single trailing `[]` marker without adding an empty key segment.
       */
      if (isTrailingEmptyBracket) {
        position = closeIndex + 1
        continue
      }

      /**
       * Reject empty leading or intermediate bracket segments.
       */
      if (segment === '') {
        return null
      }

      segments.push(segment)
      position = closeIndex + 1
    }

    return segments
  }

  /**
   * Return whether any decoded segment matches a prototype-pollution key.
   */
  #hasForbiddenSegment(segments: readonly string[]): boolean {
    return segments.some((segment) => FORBIDDEN_KEYS.has(this.#decodeKeySegment(segment)))
  }

  /**
   * Decode a single key segment the same way `picoquery` does (`+` to space and
   * percent-decoding), falling back to the raw text on malformed sequences.
   */
  #decodeKeySegment(segment: string): string {
    const withSpaces = segment.includes('+') ? segment.replace(PLUS_CHARACTER, ' ') : segment

    /**
     * Skip `decodeURIComponent` when no percent-encoded sequence is present.
     */
    if (!withSpaces.includes('%')) {
      return withSpaces
    }

    try {
      return decodeURIComponent(withSpaces)
    } catch (error) {
      /**
       * Fall back to the raw segment on malformed percent-encoding.
       */
      if (error instanceof URIError) {
        debug('falling back to raw state key segment after malformed percent-encoding')
        return withSpaces
      }
      throw error
    }
  }

  /**
   * Re-encode unwrapped segments as a `picoquery` bracket key (`first[second][third]`).
   */
  #joinInnerKey(segments: readonly string[]): string {
    const [first, ...rest] = segments
    const root = first ?? ''

    /**
     * Avoid allocating bracket suffixes for flat top-level keys.
     */
    if (rest.length === 0) {
      return root
    }

    return `${root}${rest.map((segment) => `[${segment}]`).join('')}`
  }

  /**
   * Parse one namespace’s pairs with `picoquery` and sanitize the result into a
   * null-prototype `RawStateRecord`.
   */
  #parseNamespace(pairs: readonly string[]): RawStateRecord {
    /**
     * Skip `picoquery` when no pairs matched this namespace.
     */
    if (pairs.length === 0) {
      return Object.create(null) as RawStateRecord
    }

    const raw = parseQuery(pairs.join('&'), PICOQUERY_OPTIONS)
    return this.#sanitizeRecord(raw, 0)
  }

  /**
   * Parse each embed bucket into a null-prototype map of embed ID to sanitized
   * `RawStateRecord`.
   */
  #parseEmbedNamespaces(embedPairs: Map<string, string[]>): Record<string, RawStateRecord> {
    const embedStates = Object.create(null) as Record<string, RawStateRecord>

    embedPairs.forEach((pairs, embedId) => {
      const parsed = this.#parseNamespace(pairs)

      /**
       * Omit embeds whose entries were all discarded during sanitization.
       */
      if (Object.keys(parsed).length === 0) {
        debug('omitting embed state slice with no valid entries after sanitization')
        return
      }

      embedStates[embedId] = parsed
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
   * nested plain objects.
   */
  #sanitizeArray(values: readonly unknown[]): RawStateValue | undefined {
    const hasPrototypeCollision = typeof values[0] === 'function'
    const strings = values.filter((item): item is string => typeof item === 'string')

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

    const expectedStringCount = hasPrototypeCollision ? values.length - 1 : values.length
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
