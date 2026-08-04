/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** Builds the node of a builder that has no slots. */
export const TO_NODE = Symbol.for('toNode')

/** Carries a field's own name, so a resource can look the field up by it. */
export const FIELD_NAME = Symbol.for('fieldName')

/** Builds the node of a builder that has slots, filling them on the way. */
export const RESOLVE = Symbol.for('resolve')

/** Searches a builder's slots for one zone and returns that zone's node. */
export const RESOLVE_FOR = Symbol.for('resolveFor')

/**
 * Builds the wire shape of an action's response. It is a symbol for the reason
 * `TO_NODE` is: a handler author sees `notify()` and nothing else on what they
 * return, and the conversion stays reachable from the one place that needs it.
 */
export const TO_RESPONSE = Symbol.for('toResponse')
