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

import { LookupSearchInput } from './lookup_search_input.tsx'
import { LookupOptionsInput } from './lookup_options_input.tsx'
import type { FieldInputProps } from '../types.ts'

const warnedRefs = new Set<string>()

/**
 * Edits a `ref` field through its lookup ([[0099]], [[0154]]): a picker
 * with a search for the search variant, a closed list for the options
 * variant. Both write the record's `value` field as the input's value. A
 * ref with no variant has nothing to offer and renders nothing, once
 * warned.
 */
export function RefInput({ field, name, disabled }: FieldInputProps<RefField>): React.ReactNode {
  const variant = field.inputVariant

  if (variant === undefined) {
    if (!warnedRefs.has(field.name)) {
      warnedRefs.add(field.name)
      console.warn(
        `[backlit] ref field "${field.name}" has no lookup input variant; rendering nothing.`
      )
    }
    return null
  }

  if (variant.kind === 'search') {
    return (
      <LookupSearchInput
        name={name}
        variant={variant}
        cardinality={field.cardinality}
        disabled={disabled}
      />
    )
  }

  return <LookupOptionsInput name={name} variant={variant} disabled={disabled} />
}
