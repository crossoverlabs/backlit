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
import type { Field } from './main.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

/**
 * Several fields that are one property of the record. An address written over
 * five fields is one `Address`, not five properties a renderer happens to
 * stack.
 *
 * Grouping is decided where a screen is composed rather than where a resource is
 * declared, so the record arrives flat and the children are read from it under
 * their own names. What travels is an object at the group's name holding those
 * children, which is what lets whatever draws it recurse the same way at every
 * level.
 *
 * The label is required, as it is on every field. A group with no label says
 * only "draw these together", which is a layout instruction rather than a
 * statement about the record, and how the parts are laid out belongs to
 * whatever is drawing them.
 */
export type GroupField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'group'> & {
      kind: 'group'
      fields: Field[]
    }
>
