/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { HasField, RefField } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Reads one related value: the text to show, and the address tail when the
 * field's display hint links somewhere. The keys are there by the time a value
 * reaches a renderer — the remapper refuses a related record missing any it
 * needs and trims the rest away ([[0084]], [[0095]]) — so this reads a shape
 * rather than defending against one.
 *
 * A value that is ready display text carries no keys at all, which is what an
 * unlinked relation arrives as.
 */
function toRelated(
  value: unknown,
  field: RefField | HasField
): { label: string; params: string[] | undefined } {
  if (value === null || typeof value !== 'object') {
    return { label: String(value ?? ''), params: undefined }
  }

  const record = value as Record<string, unknown>
  const target = field.displayHint

  return {
    label: String(record[field.displayKey] ?? ''),
    params:
      target === undefined ? undefined : target.params.map((key) => String(record[key] ?? '')),
  }
}

/**
 * Renders a relation's value: the display text, as a link when the field's
 * display hint targets a view ([[0094]]) and as plain text otherwise.
 *
 * The link target carries the view and the keys to read off each related
 * record for its params; the host's link turns the address into a URL
 * ([[0065]]), so nothing here knows what that URL is.
 *
 * A relation pointing at several — a has, or a ref whose `cardinality` is
 * `many` — arrives as an array and draws as one link after another, which is
 * why this maps rather than reading one value.
 *
 * A record whose param values came through empty draws as plain text: that is
 * data missing rather than a mistake, and a link to nowhere is worse than
 * none.
 */
export function RefDisplay({
  field,
  value,
}: FieldPrimitiveProps<RefField | HasField>): React.ReactNode {
  const { link: Link } = useBacklit()

  if (value === null || value === undefined) {
    return ''
  }

  const target = field.displayHint
  const records = Array.isArray(value) ? value : [value]

  return records.map((record, index) => {
    const { label, params } = toRelated(record, field)
    const complete = params !== undefined && params.every((segment) => segment !== '')

    return (
      // Related records are fixed per response and two may share a label, so
      // the index is the stable key here.
      // eslint-disable-next-line @eslint-react/no-array-index-key
      <span key={index}>
        {index === 0 ? null : ', '}
        {target === undefined || !complete ? (
          label
        ) : (
          <Link
            resource={target.resource}
            params={params}
            view={target.view}
            className="text-blue-700 underline"
          >
            {label}
          </Link>
        )}
      </span>
    )
  })
}
