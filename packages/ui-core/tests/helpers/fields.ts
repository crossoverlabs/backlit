import type { NumberField } from '@usebacklit/protocol'

type PlainSummaryNumberField = Extract<NumberField, { format?: undefined; role: 'summary' }>

export function numberField(
  overrides: Partial<PlainSummaryNumberField> = {}
): PlainSummaryNumberField {
  return {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'summary',
    variant: 'plain',
    ...overrides,
  }
}
