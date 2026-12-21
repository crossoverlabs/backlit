/*
 * Register the builder and remappers for the custom `rating` field and the
 * remappers for the custom `print` role.
 */

import type { FieldBase } from '@usebacklit/protocol'
import {
  BlocksFactory,
  builtinRemappers,
  FieldBuilder,
  FieldsFactory,
  remappers,
  TO_NODE,
  type BlockBuilderContract,
  type Context,
  type FieldBuilderContract,
  type FieldNodeOptions,
  type GetFieldRoleOptionsFor,
  type ReportDefect,
} from '@usebacklit/sdk'
import { FIELD_NAME, NODE_FOR, VALUE_FOR, type FIELD_VALUE } from '@usebacklit/sdk/symbols'

import type { NoteBlock, RatingField } from './protocol.ts'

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
    return remappers.remapField(node, row as Record<string, unknown>, report)
  }
}

/** Builds a custom `note` block from outside Backlit. */
export class NoteBlockBuilder implements BlockBuilderContract<NoteBlock> {
  #title: string

  constructor(title: string) {
    this.#title = title
  }

  async [TO_NODE](_ctx: Context): Promise<NoteBlock> {
    return {
      kind: 'note',
      title: this.#title,
      slots: { content: [] },
    }
  }
}

declare module '@usebacklit/sdk' {
  interface FieldsFactory {
    rating<Name extends string>(name: Name, options?: RatingFieldOptions): RatingFieldBuilder<Name>
  }

  interface BlocksFactory {
    note(title: string): NoteBlockBuilder
  }
}

FieldsFactory.macro('rating', function (name, options) {
  return new RatingFieldBuilder(name, options)
})

BlocksFactory.macro('note', function (title) {
  return new NoteBlockBuilder(title)
})

/** Normalizes a whole number from 0 to the highest rating. */
function normalizeRating(value: unknown, field: RatingField, report: ReportDefect): unknown {
  if (value === null || value === undefined) {
    return null
  }
  const max = field.max ?? 5
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > max) {
    report(`expected a whole number from 0 to ${max}`)
    return undefined
  }
  return value
}

remappers.registerRole('summary', {
  ...builtinRemappers.summary,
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

remappers.registerRemappers('input', {
  rating: {
    remap: (value, field, _record, _registry, report) => normalizeRating(value, field, report),
  },
})

remappers.registerRole('print', {
  boolean: { remap: builtinRemappers.summary.boolean.remap, defaultVariant: 'yes_no' },
  text: { remap: builtinRemappers.summary.text.remap },
  number: { remap: builtinRemappers.summary.number.remap, defaultVariant: 'plain' },
})
