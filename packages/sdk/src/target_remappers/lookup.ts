/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LookupTarget } from '@backlit/contract'

import type { ReportDefect } from '../types.ts'

/** Whether a value is already the selected-option pair used on the wire. */
function isSelectedOption(value: unknown): value is {
  value: unknown
  label: unknown
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === 2 &&
    'value' in value &&
    'label' in value
  )
}

/**
 * Remaps one stored lookup value for an input.
 *
 * A scalar is already the stored value. A selected-option pair is already the
 * wire value. A fetched record becomes that pair through the target's pick and
 * the relation's display key.
 */
export function remapLookupTarget(
  target: LookupTarget,
  value: unknown,
  displayKey: string,
  report: ReportDefect
): unknown {
  if (typeof value === 'string' || typeof value === 'number') {
    return value
  }

  if (isSelectedOption(value)) {
    return value
  }

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return report(`expected the related record or its stored value, got ${typeof value}`)
  }

  const record = value as Record<string, unknown>
  if (!Object.hasOwn(record, target.pick)) {
    return report(`related record is missing "${target.pick}", the lookup's pick`)
  }

  return {
    value: record[target.pick],
    label: String(record[displayKey] ?? ''),
  }
}
