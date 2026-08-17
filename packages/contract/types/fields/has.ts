/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { Field } from './main.ts'
import type { Cardinality, FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

/**
 * A value that denotes the related records pointing back at this one. It
 * displays through fields of the target resource the way a ref does:
 * `display` nests the field each related record is read through. It is
 * never one input control. The values arrive resolved, so no key crosses
 * the wire.
 */
export type HasField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'has'> & {
      kind: 'has'
      display: Field
      cardinality?: Cardinality
    }
>
