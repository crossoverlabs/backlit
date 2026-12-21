import {
  FieldBuilder,
  FieldsFactory,
  remappers,
  type FieldBuilderContract,
  type FieldLabelOptions,
  type FieldNodeOptions,
  type GetFieldRoleOptionsFor,
  type ReportDefect,
} from '@usebacklit/sdk'
import { FIELD_NAME, NODE_FOR, VALUE_FOR } from '@usebacklit/sdk/symbols'

import type { RatingField } from './protocol.ts'

export type RatingFieldOptions = FieldLabelOptions & {
  max?: number
} & GetFieldRoleOptionsFor<'rating'>

/** Builds a rating field's protocol JSON and normalizes its value for each record. */
export class RatingFieldBuilder<Name extends string>
  extends FieldBuilder
  implements FieldBuilderContract<Name, number, Record<string, unknown>>
{
  #name: Name
  #options: RatingFieldOptions

  constructor(name: Name, options: RatingFieldOptions = {}) {
    super()
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  [NODE_FOR](options: FieldNodeOptions): RatingField {
    const { label, description, max } = this.#options
    return {
      kind: 'rating',
      name: this.#name,
      label: label ?? '',
      ...(description !== undefined && { description }),
      ...(max !== undefined && { max }),
      ...this.resolveRoleAndVariant('rating', this.#name, options, this.#options),
    }
  }

  [VALUE_FOR](record: Record<string, unknown>, node: RatingField, report: ReportDefect): unknown {
    return remappers.remapField(node, record, report)
  }
}

declare module '@usebacklit/sdk' {
  interface FieldsFactory {
    rating<Name extends string>(name: Name, options?: RatingFieldOptions): RatingFieldBuilder<Name>
  }
}

FieldsFactory.macro('rating', function (name, options) {
  return new RatingFieldBuilder(name, options)
})

/** Map nullish values to null. Convert strings to numbers and accept integers from 0 to max. */
function normalizeRating(
  value: unknown,
  field: RatingField,
  report: ReportDefect
): number | null | undefined {
  if (value === null || value === undefined) {
    return null
  }
  const max = field.max ?? 5
  const rating =
    typeof value === 'string' ? (value.trim() === '' ? Number.NaN : Number(value.trim())) : value
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 0 || rating > max) {
    report(`expected a whole number from 0 to ${max}, got ${JSON.stringify(value)}`)
    return undefined
  }
  return rating
}

remappers.registerRemappers('summary', {
  rating: {
    remap: (value, field, _record, _registry, report) => normalizeRating(value, field, report),
    defaultVariant: 'stars',
  },
})

remappers.registerRemappers('detail', {
  rating: {
    remap: (value, field, _record, _registry, report) => normalizeRating(value, field, report),
    defaultVariant: 'stars',
  },
})
