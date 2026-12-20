/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from '../tones.ts'
import type { FieldBase } from './base.ts'
import type { GetFieldRoleAndVariantFor } from './roles.ts'

type Prettify<T> = { [K in keyof T]: T[K] } & {}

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
 * declaration merging without breaking existing text fields. Map each format
 * name to its options object.
 */
export interface TextFormats {}

/** The name of a text format registered in `TextFormats`. */
export type TextFormat = Extract<keyof TextFormats, string>

/**
 * Match each text format to its allowed options. Without a format, no
 * format-specific options are added.
 */
export type TextFormatAndOptions =
  | { format?: never }
  | {
      [Format in TextFormat]: Prettify<{ format: Format } & TextFormats[Format]>
    }[TextFormat]

/**
 * A text value with a record-specific tone for a badge or indicator. Without an
 * override, send the string directly.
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
  } & TextFormatAndOptions &
    GetFieldRoleAndVariantFor<'text'>
>
