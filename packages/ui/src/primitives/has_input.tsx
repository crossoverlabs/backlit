/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { get } from 'react-hook-form'
import type { HasField } from '@backlit/contract'

import { useBacklit, useFormInitial } from '../context.ts'
import type { FieldInputProps } from '../types.ts'

/** Renders a has relation as input-role text or links. It does not submit a control. */
export function HasInput({ field, name }: FieldInputProps<HasField>): React.ReactNode {
  const { link: Link } = useBacklit()
  const initial = useFormInitial()
  const value = get(initial, name) as unknown

  if (value === null || value === undefined) {
    return ''
  }

  const records = Array.isArray(value) ? value : [value]

  return records.map((member, index) => {
    const record =
      typeof member === 'object' && member !== null && !Array.isArray(member)
        ? (member as Record<string, unknown>)
        : undefined
    const label = record === undefined ? String(member) : String(record[field.displayKey] ?? '')
    const args =
      record === undefined || field.inputVariant === undefined
        ? undefined
        : field.inputVariant.argsKeys.map((key) => String(record[key] ?? ''))
    const complete = args !== undefined && args.every((segment) => segment !== '')

    return (
      // The related records are fixed for this response and can share a label.
      // eslint-disable-next-line @eslint-react/no-array-index-key
      <span key={index}>
        {index === 0 ? null : ', '}
        {field.inputVariant === undefined || !complete ? (
          label
        ) : (
          <Link
            resource={field.inputVariant.resource}
            args={args}
            view={field.inputVariant.view}
            className="text-blue-700 underline"
          >
            {label}
          </Link>
        )}
      </span>
    )
  })
}
