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
 * Thrown when a resource is loaded by a name the app never registered. This is
 * the request-time boundary where an address is resolved, so an unknown name is
 * a not-found, thrown as a branded error a host can map to its own response.
 * Args fill the message: the resource name.
 */
export const E_UNKNOWN_RESOURCE = createError<[name: string]>(
  'Resource "%s" is not registered on the app.',
  'E_UNKNOWN_RESOURCE'
)

/**
 * Thrown when two zones in one view share an id. An id is how a zone is
 * addressed for refresh ([[0021]]), so a duplicate leaves both unaddressable —
 * structural invalidity, which throws rather than reporting a defect ([[0029]]).
 *
 * This is the one zone rule the types cannot carry, because an id is a runtime
 * string. The walk registers every zone it meets, skipped ones included, so a
 * duplicate surfaces on every request rather than only the ones that reach both
 * ([[0056]]). Args fill the message: the duplicated id.
 */
export const E_DUPLICATE_ZONE = createError<[id: string]>(
  'Duplicate zone "%s" in one view. A zone id must be unique within its view.',
  'E_DUPLICATE_ZONE'
)
