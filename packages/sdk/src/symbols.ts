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

/**
 * Builds the per-record half of a builder whose node's per-record members
 * travel with the data. A builder that wants per-record data to travel
 * defines it, and the consumer of the builder calls it once per record; a
 * builder without it has nothing that varies per record.
 */
export const VALUE_FOR = Symbol.for('valueFor')

/** Carries a field's own name, so a resource can look the field up by it. */
export const FIELD_NAME = Symbol.for('fieldName')

/**
 * Carries the value a field's kind puts on the wire, at the type level only.
 * Nothing is ever assigned under it — it exists so the kind declares its
 * remapped shape once and everything downstream reads it: a lookup's pick, a
 * form's binding, a renderer's component.
 */
export const FIELD_VALUE = Symbol.for('fieldValue')

/**
 * Carries the row a field reads, at the type level only — the same record
 * `VALUE_FOR` is called with at emit. Nothing is ever assigned under it —
 * it exists so the place that knows the row can state it (a block holding
 * the data, a relation naming its target) and the field's own callbacks
 * are typed by it, with a wrong match refused where field meets data.
 */
export const FIELD_ROW = Symbol.for('fieldRow')
