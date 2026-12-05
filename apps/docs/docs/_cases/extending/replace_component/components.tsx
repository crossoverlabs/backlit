import type { BooleanField } from '@usebacklit/protocol'
import type { ComponentRegistry, FieldValueProps } from '@usebacklit/ui'

/** Renders a boolean as "Yes" or "No" on a record's show page. */
function BooleanDetail({ value }: FieldValueProps<BooleanField>) {
  if (value === null || value === undefined) {
    return null
  }
  return <span>{value === true ? 'Yes' : 'No'}</span>
}

export const components = {
  booleanDetail: BooleanDetail,
} satisfies ComponentRegistry
