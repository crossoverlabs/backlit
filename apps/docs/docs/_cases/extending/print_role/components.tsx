import type { BooleanField } from '@usebacklit/protocol'
import type { ComponentRegistry, FieldValueProps } from '@usebacklit/ui'

/** Renders a boolean as "Yes" or "No", or as a checked or empty box. */
function BooleanPrint({ field, value }: FieldValueProps<Extract<BooleanField, { role: 'print' }>>) {
  if (value === null || value === undefined) {
    return null
  }
  if (field.variant === 'check') {
    return <span>{value === true ? '☑' : '☐'}</span>
  }
  return <span>{value === true ? 'Yes' : 'No'}</span>
}

export const components = {
  booleanPrint: BooleanPrint,
} satisfies ComponentRegistry
