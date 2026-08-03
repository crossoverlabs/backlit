/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createError } from '@poppinss/exception'

/**
 * Thrown at emit when a field kind reaches coercion with no registered remapper.
 * That is a configuration gap — a kind added to `Fields` but never given a
 * coercion — not bad data, so it fails loud. Args fill the message: field kind,
 * then field key.
 */
export const E_MISSING_FIELD_REMAPPER = createError<[kind: string, key: string]>(
  'No remapper for field kind "%s" (field "%s"). Register one globally with ' +
    'registerRemapper() or per-table via useRemapper().',
  'E_MISSING_FIELD_REMAPPER'
)

/**
 * Thrown when a navigation entry points at a resource the app never registered.
 * That is an authoring mistake — a typo or a resource left off the app — so it
 * fails loud at compose. Args fill the message: the entry's label, then the
 * unknown resource key.
 */
export const E_UNKNOWN_NAVIGATION_RESOURCE = createError<[label: string, resource: string]>(
  'Navigation entry "%s" points at resource "%s", which is not registered on the app.',
  'E_UNKNOWN_NAVIGATION_RESOURCE'
)

/**
 * Thrown when the same resource name is registered in two areas. Resource names
 * are globally unique because the wire addresses a resource by name alone, with
 * no area in it — two areas claiming one name would leave the address
 * ambiguous. Args fill the message: the name, then the two areas.
 */
export const E_DUPLICATE_RESOURCE = createError<[name: string, first: string, second: string]>(
  'Resource "%s" is registered in both the "%s" and "%s" areas. Resource names must be unique across areas.',
  'E_DUPLICATE_RESOURCE'
)

/**
 * Thrown when two views are registered under the same id on one resource. A
 * view id must be unique within its resource, since it is how the view is
 * addressed. Args fill the message: the view id, then the resource name.
 */
export const E_DUPLICATE_VIEW = createError<[id: string, resource: string]>(
  'Duplicate view "%s" defined on resource "%s".',
  'E_DUPLICATE_VIEW'
)

/**
 * Thrown when two fields on one resource share a name. A field name is the key
 * its value travels under, so two fields claiming one name would overwrite each
 * other. Args fill the message: the field name, then the resource name.
 */
export const E_DUPLICATE_FIELD = createError<[name: string, resource: string]>(
  'Duplicate field "%s" defined on resource "%s".',
  'E_DUPLICATE_FIELD'
)

/**
 * Thrown when a field is picked by a name the resource does not have. The types
 * already refuse an unknown name, so reaching this means the name came from
 * somewhere untyped. Args fill the message: the field name, then the resource
 * name.
 */
export const E_UNKNOWN_FIELD = createError<[name: string, resource: string]>(
  'Cannot pick unknown field "%s" from resource "%s".',
  'E_UNKNOWN_FIELD'
)

/**
 * Thrown when two actions are registered under the same id on one resource. An
 * action id must be unique within its resource, since the pair is what names
 * the action everywhere — `orders.place` — and two claiming one name would
 * leave the address ambiguous. Args fill the message: the action id, then the
 * resource name.
 */
export const E_DUPLICATE_ACTION = createError<[id: string, resource: string]>(
  'Duplicate action "%s" defined on resource "%s".',
  'E_DUPLICATE_ACTION'
)

/**
 * Thrown when a payload does not pass an action's schema. The schema's issues
 * ride on `cause`, so whoever catches this — a host turning it into a response,
 * a form mapping issues back onto fields — has the full report rather than a
 * flattened message. Args fill the message: the action's unique name.
 */
export const E_ACTION_VALIDATION_FAILED = createError<[action: string]>(
  'Validation failed for action "%s".',
  'E_ACTION_VALIDATION_FAILED'
)

/**
 * Thrown by `ctx.fail()` when a handler refuses the payload — an email already
 * taken, a card declined, a slot booked while the form was open. The schema
 * could not have known any of it, and the handler is the only place that can,
 * so it says so in the same terms the schema does: the issues ride on `cause`
 * and reach a form as `ActionIssue[]`, indistinguishable in shape from a
 * validation failure. Args fill the message: the action's unique name.
 */
export const E_ACTION_FAILED = createError<[action: string]>(
  'Action "%s" refused the payload.',
  'E_ACTION_FAILED'
)

/**
 * Thrown when a resource is loaded by a name the app never registered. This is
 * where a request's address is turned into something real, so an unknown name is
 * a not-found rather than a mistake in the code, and a host can map it to
 * whatever response it wants. Args fill the message: the resource name.
 */
export const E_UNKNOWN_RESOURCE = createError<[name: string]>(
  'Resource "%s" is not registered on the app.',
  'E_UNKNOWN_RESOURCE'
)

/**
 * Thrown when a row view or a row action is reached without the row it is
 * addressed by ([[0093]]). Either exists to work on one row and has no answer
 * without one, so this fails before the resolver or the schema runs rather than
 * handing either an `undefined` to discover. A host reads `needsRow` to answer
 * the address as a not-found instead of reaching this at all. Args fill the
 * message: the resource name, then the view or action id.
 */
export const E_ROW_ID_REQUIRED = createError<[resource: string, id: string]>(
  '"%s.%s" is addressed by a row and was reached without one.',
  'E_ROW_ID_REQUIRED'
)

/**
 * Thrown when two zones in one view share an id. An id is how a refresh asks for
 * a zone, so a duplicate leaves neither of them reachable. That is a broken tree
 * rather than bad data, which is why it throws instead of being reported.
 *
 * This is the one zone rule the types cannot carry, because an id is a string
 * decided at runtime. Every zone registers its id, including the ones a partial
 * request skips, so a duplicate throws on every request rather than only the
 * ones that reach both. Args fill the message: the duplicated id.
 */
export const E_DUPLICATE_ZONE = createError<[id: string]>(
  'Duplicate zone "%s" in one view. A zone id must be unique within its view.',
  'E_DUPLICATE_ZONE'
)

/**
 * Thrown at emit when a table's footer names a column the table does not have.
 * A footer line puts its values under named columns, so a name that matches
 * none has nowhere to go — that is a typo rather than missing data, and missing
 * data is what an undefined value already covers. Args fill the message: the
 * line's label, then the unknown column name.
 */
export const E_UNKNOWN_FOOTER_COLUMN = createError<[label: string, column: string]>(
  'Table footer "%s" puts a value under column "%s", which the table does not have.',
  'E_UNKNOWN_FOOTER_COLUMN'
)

/**
 * Thrown at emit when a table's footer puts a value under the first column. The
 * label of a footer line occupies the columns before the first one it names, so
 * naming the first leaves the label nowhere to sit. Args fill the message: the
 * line's label, then the first column's name.
 */
export const E_FOOTER_LABEL_HAS_NO_ROOM = createError<[label: string, column: string]>(
  'Table footer "%s" puts a value under "%s", the first column, leaving its label nowhere to sit.',
  'E_FOOTER_LABEL_HAS_NO_ROOM'
)
