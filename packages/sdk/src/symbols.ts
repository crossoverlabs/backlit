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
 * travel with the data ([[0129]]). A builder that wants per-record data
 * to travel defines it, and the consumer of the builder calls it once per
 * record; a builder without it has nothing that varies per record.
 */
export const VALUE_FOR = Symbol.for('valueFor')

/** Carries a field's own name, so a resource can look the field up by it. */
export const FIELD_NAME = Symbol.for('fieldName')

/** Finds the field builder at a data path. */
export const FIELD_FOR = Symbol.for('fieldFor')

/** Finds the repeater builder registered at a form key. */
export const REPEATER_FOR = Symbol.for('repeaterFor')

/**
 * Carries the value a field's kind puts on the wire, at the type level only.
 * Nothing is ever assigned under it — it exists so the kind declares its
 * remapped shape once and everything downstream reads it: a lookup's pick, a
 * form's binding, a renderer's primitive.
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

/** Carries a filter's own name, so a declaration can be read by it. */
export const FILTER_NAME = Symbol.for('filterName')

/**
 * Carries the value a filter's kind parses to, at the type level only.
 * Nothing is ever assigned under it — it exists so the kind declares its
 * parsed shape once and the filters atom reads it into its return type.
 */
export const FILTER_VALUE = Symbol.for('filterValue')

/**
 * Carries an atom's registered root keyword ([[0124]]): `f` on the filter
 * bar, `p` on the paginator, `s` on the sorter. The context reads it to
 * divide the search state by kind, and registration reads it to refuse two
 * kinds claiming one keyword.
 */
export const KEYWORD = Symbol.for('keyword')

/**
 * Parses raw URL values into typed values — a filter kind's value, or an
 * atom's scope group ([[0123]]). It is a symbol for the reason `TO_NODE` is:
 * an author sees the declaration methods, and parsing stays reachable from
 * the one place that runs it.
 */
export const PARSE = Symbol.for('parse')

/**
 * Turns a filter kind's parsed value into its URL value, the mirror of
 * `PARSE` ([[0169]]). A link to a filtered view runs it, so an author writes
 * the parsed value and never a URL spelling.
 */
export const STRINGIFY = Symbol.for('stringify')

/**
 * Carries the callback that changes an atom's parsed values into a query
 * ([[0194]]). The atom holds it from its definition, and `ctx.parse` binds it
 * to the values as `apply`. It is a symbol for the reason `PARSE` is: an
 * author calls `apply` on the parsed state, and the callback stays reachable
 * from the one place that binds it.
 */
export const APPLY = Symbol.for('apply')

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
