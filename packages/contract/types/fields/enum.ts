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
import type { Cardinality, FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'
import type { OptionsInputVariant, SearchInputVariant } from './lookup_variants.ts'

/**
 * `badge` draws each option as a badge in its tone, `text` joins the
 * labels, and `indicator` draws a mark before each label ([[0200]]): in
 * the option's tone, or in a hue derived from the option's value when it
 * has none.
 */
export interface EnumDisplayVariants {
  badge: 'badge'
  text: 'text'
  indicator: 'indicator'
}

export type EnumDisplayVariant = EnumDisplayVariants[keyof EnumDisplayVariants]

/**
 * The static variants draw the options on the node. The lookup variants
 * fetch them ([[0154]]); the options on the node then serve display alone.
 */
export interface EnumInputVariants {
  select: 'select'
  radio: 'radio'
  checkboxes: 'checkboxes'
  search: SearchInputVariant
  options: OptionsInputVariant
}

export type EnumInputVariant = EnumInputVariants[keyof EnumInputVariants]

export type EnumOption = { value: string; label: string; tone?: Tone }

export type EnumField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'enum'> & {
      kind: 'enum'
      options: EnumOption[]
      cardinality?: Cardinality
    }
>
