import type { FieldRole } from '@backlit/protocol'
import {
  FIELD_NAME,
  FieldsFactory,
  remappers,
  TO_NODE,
  VALUE_FOR,
  type FieldBuilderContract,
  type ReportDefect,
} from '@backlit/sdk'

import type { RatingField } from './protocol.ts'

export type RatingFieldOptions = Partial<
  Pick<RatingField, 'label' | 'description' | 'max' | 'summaryVariant' | 'detailVariant'>
>

/** Builds a rating field's protocol JSON and normalizes its value for each record. */
export class RatingFieldBuilder<Name extends string> implements FieldBuilderContract<Name, number> {
  #name: Name
  #options: RatingFieldOptions

  constructor(name: Name, options: RatingFieldOptions = {}) {
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  [TO_NODE](): RatingField {
    const { label, ...options } = this.#options
    return { kind: 'rating', name: this.#name, ...options, label: label ?? '' }
  }

  [VALUE_FOR](
    record: Record<string, unknown>,
    node: RatingField,
    report: ReportDefect,
    options: { role?: FieldRole } = {}
  ): unknown {
    const role = options.role ?? 'summary'
    return remappers.remapField(node, record, record[this.#name], role, 'summary', report)
  }
}

declare module '@backlit/sdk' {
  interface FieldsFactory {
    rating<Name extends string>(name: Name, options?: RatingFieldOptions): RatingFieldBuilder<Name>
  }
}

FieldsFactory.macro('rating', function (name, options) {
  return new RatingFieldBuilder(name, options)
})

/** Normalizes a whole number from 0 to the highest rating, and reports any other value as a defect. */
function normalizeRating(value: unknown, field: RatingField, report: ReportDefect): unknown {
  if (value === null || value === undefined) {
    return null
  }
  const max = field.max ?? 5
  const rating = typeof value === 'string' ? Number(value.trim()) : value
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 0 || rating > max) {
    return report(`expected a whole number from 0 to ${max}, got ${JSON.stringify(value)}`)
  }
  return rating
}

remappers.registerRemappers('summary', {
  rating: (value, field, _record, _parent, report) => normalizeRating(value, field, report),
})

remappers.registerRemappers('detail', {
  rating: (value, field, _record, _parent, report) => normalizeRating(value, field, report),
})
