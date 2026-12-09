/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { Tone } from '../tones.ts'
import type { FieldBase } from './base.ts'
import type { GetFieldRoleAndVariantFor } from './roles.ts'

/** The Summary role variants of a text field. The default is `plain`. */
export interface TextSummaryVariants {
  plain: 'plain'
  badge: 'badge'
  indicator: 'indicator'
}

export type TextSummaryVariant = TextSummaryVariants[keyof TextSummaryVariants]

/** The Detail role variants of a text field. The default is `plain`. */
export interface TextDetailVariants {
  plain: 'plain'
  badge: 'badge'
  indicator: 'indicator'
}

export type TextDetailVariant = TextDetailVariants[keyof TextDetailVariants]

/** The Input role variants of a text field. The default is `input`. */
export interface TextInputVariants {
  input: 'input'
  textarea: 'textarea'
}

export type TextInputVariant = TextInputVariants[keyof TextInputVariants]

/**
 * The open registry of text formats. Each format adds itself here by
 * declaration merging without breaking existing text fields.
 */
export interface TextFormats {}

export type TextFormat = TextFormats[keyof TextFormats]

/**
 * The value of a text field when a `configure` callback gives options for
 * one record: the string and its tone. Used only with the `badge` and
 * `indicator` variants. With no options for the record, the value is a plain
 * string.
 */
export type TextRecordValue = {
  value: string
  tone: Tone
}

/** A text field, as the server sends it for one role. */
export type TextField = Prettify<
  FieldBase & {
    kind: 'text'
    /** The fixed tone of the field, present only for `badge` and `indicator`. */
    tone?: Tone
  } & GetFieldRoleAndVariantFor<'text'>
>
