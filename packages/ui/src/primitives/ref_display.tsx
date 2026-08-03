/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { RefField } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Reads one related record: what to show of it, and which row it is. Both keys
 * are there by the time a value reaches a renderer — the remapper refuses a
 * related record missing either ([[0084]]) — so this reads a shape rather than
 * defending against one.
 */
function toRelated(record: unknown, field: RefField): { label: string; rowId: string } {
  if (record === null || typeof record !== 'object') {
    return { label: String(record), rowId: '' }
  }

  const values = record as Record<string, unknown>

  return {
    label: String(values[field.target.displayKey] ?? ''),
    rowId: String(values[field.target.linkIdentifier] ?? ''),
  }
}

/**
 * Renders a field pointing at another record as a way to reach it ([[0093]]).
 *
 * The identifier has been carried on every relation since relations existed and
 * had nowhere to lead. The row view its target names is the other half of the
 * address, and the application's link turns the pair into a URL ([[0065]]), so
 * nothing here knows what that URL is.
 *
 * A ref pointing at several — the many-to-many a `cardinality` of `many`
 * declares — arrives as an array and draws as a run of links, which is why this
 * maps rather than reading one record.
 *
 * A record whose identifier came through empty draws as plain text: that is
 * data missing rather than a mistake, and a link to nowhere is worse than none.
 */
export function RefDisplay({ field, value }: FieldPrimitiveProps<RefField>): React.ReactNode {
  const { link: Link } = useBacklit()

  if (value === null || value === undefined) {
    return ''
  }

  const records = Array.isArray(value) ? value : [value]

  return records.map((record, index) => {
    const { label, rowId } = toRelated(record, field)

    return (
      // Related records are fixed per response and two may share a label, so
      // the index is the stable key here.
      // eslint-disable-next-line @eslint-react/no-array-index-key
      <span key={index}>
        {index === 0 ? null : ', '}
        {rowId === '' ? (
          label
        ) : (
          <Link
            resource={field.target.resource}
            rowId={rowId}
            view={field.target.view}
            className="text-blue-700 underline"
          >
            {label}
          </Link>
        )}
      </span>
    )
  })
}
