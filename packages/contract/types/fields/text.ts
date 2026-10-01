/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { Tone } from '../tone.ts'
import type { FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

/**
 * What a text value is ([[0165]]). The format says what the string holds,
 * not how it is shown. The input control derives from it: `email`, `url`,
 * and `phone` pick the input type, `markdown` picks the editor with a
 * preview. A `markdown` value is Markdown source on the wire in every role;
 * the renderer draws it. An `identifier` is a value a person copies and
 * compares by eye ([[0199]]): a key, an order number, a SKU. The renderer
 * draws it in a monospace font with a copy control, and the value on the
 * wire is the string as before. A `secret` is a value a person types and
 * must not see on the screen, such as a password or an API key: the input
 * hides the characters, and a display shows a mask, not the value.
 *
 * An extension adds a format by merging into this interface.
 */
export interface TextFormats {
  email: 'email'
  url: 'url'
  phone: 'phone'
  markdown: 'markdown'
  identifier: 'identifier'
  secret: 'secret'
}

export type TextFormat = TextFormats[keyof TextFormats]

/**
 * The display variants of a text field. What a text value is lives on
 * `format` ([[0165]]); a variant says how it is shown. `indicator` draws a
 * coloured mark before the value ([[0200]]). The interface stays open so an
 * extension can add a way of showing a text value.
 */
export interface TextDisplayVariants {
  indicator: 'indicator'
}

export type TextDisplayVariant = TextDisplayVariants[keyof TextDisplayVariants]

export interface TextInputVariants {
  input: 'input'
  textarea: 'textarea'
}

export type TextInputVariant = TextInputVariants[keyof TextInputVariants]

/**
 * The data half of an indicator whose colour is not on the node ([[0132]],
 * [[0200]]): the string with the tone or the colour of this record beside
 * it. A `color` is always here and never on the node, because it is a
 * colour the end user chose and stored, not one a developer wrote.
 */
export type TextIndicatorValue = {
  value: string
  tone?: Tone
  color?: string
}

export type TextField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'text'> & {
      kind: 'text'
      /** Absent means a plain string. */
      format?: TextFormat
      /**
       * The meaning of the indicator mark, fixed for every record ([[0200]]).
       * It applies with the `indicator` display variant; absent, the mark
       * takes a hue derived from the value. Any other variant draws no mark.
       */
      tone?: Tone
    }
>
