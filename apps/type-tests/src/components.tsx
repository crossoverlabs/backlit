/*
 * What the client of an app registers for its merges: the components of the
 * `rating` kind, of the `print` role and of the `dot` variant.
 */

import type { BooleanField, TextField } from '@usebacklit/protocol'
import {
  builtinComponents,
  type ComponentRegistry,
  type FieldInputProps,
  type FieldValueProps,
} from '@usebacklit/ui'

import type { RatingField } from './protocol.ts'

const BuiltinBooleanSummary = builtinComponents.booleanSummary

/** Draws the `dot` variant, and hands `check` and `badge` to the built-in component. */
function BooleanSummary(props: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>) {
  if (props.field.variant !== 'dot') {
    return <BuiltinBooleanSummary {...props} />
  }
  return <span data-tone={props.value === true ? 'success' : 'neutral'} />
}

/** Prints a boolean as "Yes" or "No", or as a checked or empty box. */
function BooleanPrint({ field, value }: FieldValueProps<Extract<BooleanField, { role: 'print' }>>) {
  if (field.variant === 'check') {
    return <span>{value === true ? '☑' : '☐'}</span>
  }
  return <span>{value === true ? 'Yes' : 'No'}</span>
}

/** Prints a text value. */
function TextPrint({ value }: FieldValueProps<Extract<TextField, { role: 'print' }>>) {
  return <span>{typeof value === 'string' ? value : ''}</span>
}

/** Shows a rating as stars or as a number. */
function RatingSummary({
  field,
  value,
}: FieldValueProps<Extract<RatingField, { role: 'summary' }>>) {
  const rating = typeof value === 'number' ? value : 0
  return field.variant === 'number' ? (
    <span>{`${rating} / ${field.max ?? 5}`}</span>
  ) : (
    <span>{'★'.repeat(rating)}</span>
  )
}

/** Edits a rating. */
function RatingInput({
  field,
  name,
  disabled,
}: FieldInputProps<Extract<RatingField, { role: 'input' }>>) {
  return <input type="number" name={name} max={field.max ?? 5} disabled={disabled} />
}

export const components = {
  booleanSummary: BooleanSummary,
  booleanPrint: BooleanPrint,
  textPrint: TextPrint,
  ratingSummary: RatingSummary,
  ratingInput: RatingInput,
} satisfies ComponentRegistry
