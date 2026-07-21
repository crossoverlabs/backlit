/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'
import type { EnumField, RefField, RelationTarget } from '@backlit/contract'

import { HasFieldBuilder } from './has.ts'
import { RefFieldBuilder } from './ref.ts'
import { DateFieldBuilder } from './date.ts'
import { EnumFieldBuilder } from './enum.ts'
import { TextFieldBuilder } from './text.ts'
import { NumberFieldBuilder } from './number.ts'
import { BooleanFieldBuilder } from './boolean.ts'

/**
 * The factory behind the `fields` export. It is macroable: a host registers a
 * builder for a custom field kind with `FieldsFactory.macro('image', ...)` and
 * merges the method's type via `declare module '@backlit/sdk'`. Built-in kinds
 * are declared as real methods below. Any registered builder must still satisfy
 * the `Nodeable<Field> & Named<Name>` symbol contract so it composes into a
 * table's columns.
 */
export class FieldsFactory extends Macroable {
  text<Name extends string>(name: Name) {
    return new TextFieldBuilder(name)
  }

  number<Name extends string>(name: Name) {
    return new NumberFieldBuilder(name)
  }

  boolean<Name extends string>(name: Name) {
    return new BooleanFieldBuilder(name)
  }

  date<Name extends string>(name: Name) {
    return new DateFieldBuilder(name)
  }

  enum<Name extends string>(name: Name, options: EnumField['options']) {
    return new EnumFieldBuilder(name, options)
  }

  ref<Name extends string>(name: Name, target: RefField['target']) {
    return new RefFieldBuilder(name, target)
  }

  has<Name extends string>(name: Name, target: RelationTarget) {
    return new HasFieldBuilder(name, target)
  }
}

export const fields = new FieldsFactory()
