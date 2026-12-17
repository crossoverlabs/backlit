/*
 * What the server of an app registers for its merges: the builder and the
 * remappers of the `rating` kind, and the remappers of the `print` role.
 */

import type { FieldBase } from '@usebacklit/protocol'
import {
  builtinRemappers,
  FieldBuilder,
  FieldsFactory,
  remappers,
  type FieldBuilderContract,
  type FieldNodeOptions,
  type GetFieldRoleOptionsFor,
  type ReportDefect,
} from '@usebacklit/sdk'
import {
  FIELD_NAME,
  NODE_FOR,
  VALUE_FOR,
  type FIELD_ROW,
  type FIELD_VALUE,
} from '@usebacklit/sdk/symbols'

import type { RatingField } from './protocol.ts'

export type RatingFieldOptions = Partial<Pick<FieldBase, 'label' | 'description'>> & {
  max?: number
} & GetFieldRoleOptionsFor<'rating'>

/** Builds a rating field, and normalizes its value for each record. */
export class RatingFieldBuilder<Name extends string = string, Row = unknown>
  extends FieldBuilder
  implements FieldBuilderContract<Name, number, Row>
{
  #name: Name
  #options: RatingFieldOptions

  declare readonly [FIELD_VALUE]?: number

  declare readonly [FIELD_ROW]?: (row: Row) => void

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
    } as RatingField
  }

  [VALUE_FOR](row: Row, node: RatingField, report: ReportDefect): unknown {
    const record = row as Record<string, unknown>
    return remappers.remapField(node, record, record[this.#name], report)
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

/** Normalizes a whole number from 0 to the highest rating. */
function normalizeRating(value: unknown, field: RatingField, report: ReportDefect): unknown {
  if (value === null || value === undefined) {
    return null
  }
  const max = field.max ?? 5
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > max) {
    return report(`expected a whole number from 0 to ${max}`)
  }
  return value
}

remappers.registerRole('summary', {
  ...builtinRemappers.summary,
  rating: {
    remap: (value, field, _record, _parent, report) => normalizeRating(value, field, report),
    defaultVariant: 'stars',
  },
})

remappers.registerRemappers('detail', {
  rating: {
    remap: (value, field, _record, _parent, report) => normalizeRating(value, field, report),
    defaultVariant: 'stars',
  },
})

remappers.registerRemappers('input', {
  rating: {
    remap: (value, field, _record, _parent, report) => normalizeRating(value, field, report),
  },
})

remappers.registerRole('print', {
  boolean: { remap: builtinRemappers.summary.boolean.remap, defaultVariant: 'yes_no' },
  text: { remap: builtinRemappers.summary.text.remap },
  number: { remap: builtinRemappers.summary.number.remap, defaultVariant: 'plain' },
})
