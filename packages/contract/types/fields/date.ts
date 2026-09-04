/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

export interface DateDisplayVariants {
  date: 'date'
  datetime: 'datetime'
  time: 'time'
  relative: 'relative'
}

export type DateDisplayVariant = DateDisplayVariants[keyof DateDisplayVariants]

export interface DateInputVariants {
  picker: 'picker'
  input: 'input'
}

export type DateInputVariant = DateInputVariants[keyof DateInputVariants]

/**
 * What a date value is ([[0158]]). `day` is a calendar date on the wire as
 * `YYYY-MM-DD`. `datetime` is an instant on the wire as an ISO string with
 * `Z`. `time` is a wall clock time on the wire as `HH:mm`. Only `datetime`
 * applies a zone.
 */
export type DatePrecision = 'day' | 'datetime' | 'time'

export type DateField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'date'> & {
      kind: 'date'
      /** Absent means `datetime`. */
      precision?: DatePrecision
      /**
       * The IANA zone a `datetime` value belongs to, when it is not the
       * viewer's. Absent means the zone on the client context.
       */
      timeZone?: string
      /** The lowest value the picker offers, in the precision's wire format. */
      min?: string
      /** The highest value the picker offers, in the precision's wire format. */
      max?: string
      /** The minute step of the time part. Absent means `1`. */
      minuteStep?: number
    }
>
