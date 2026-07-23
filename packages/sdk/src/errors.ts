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
