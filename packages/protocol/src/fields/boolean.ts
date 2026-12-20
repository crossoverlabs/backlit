/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldBase } from './base.ts'
import type { GetFieldRoleAndVariantFor } from './roles.ts'

type Prettify<T> = { [K in keyof T]: T[K] } & {}

/** The Summary role variants of a boolean field. The default is `check`. */
export interface BooleanSummaryVariants {
  check: 'check'
  badge: 'badge'
}

export type BooleanSummaryVariant = BooleanSummaryVariants[keyof BooleanSummaryVariants]

/** The Detail role variants of a boolean field. The default is `check`. */
export interface BooleanDetailVariants {
  check: 'check'
  badge: 'badge'
}

export type BooleanDetailVariant = BooleanDetailVariants[keyof BooleanDetailVariants]

/** The Input role variants of a boolean field. The default is `checkbox`. */
export interface BooleanInputVariants {
  checkbox: 'checkbox'
  toggle: 'toggle'
}

export type BooleanInputVariant = BooleanInputVariants[keyof BooleanInputVariants]

/** A boolean field, as the server sends it for one role. */
export type BooleanField = Prettify<
  FieldBase & {
    kind: 'boolean'
  } & GetFieldRoleAndVariantFor<'boolean'>
>
