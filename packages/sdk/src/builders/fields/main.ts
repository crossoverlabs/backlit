/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { EnumField, RefField, RelationTarget } from '@backlit/contract'
import { BooleanFieldBuilder } from './boolean.ts'
import { DateFieldBuilder } from './date.ts'
import { EnumFieldBuilder } from './enum.ts'
import { HasFieldBuilder } from './has.ts'
import { NumberFieldBuilder } from './number.ts'
import { RefFieldBuilder } from './ref.ts'
import { TextFieldBuilder } from './text.ts'

export { BooleanFieldBuilder } from './boolean.ts'
export { DateFieldBuilder } from './date.ts'
export { EnumFieldBuilder } from './enum.ts'
export { HasFieldBuilder } from './has.ts'
export { NumberFieldBuilder } from './number.ts'
export { RefFieldBuilder } from './ref.ts'
export { TextFieldBuilder } from './text.ts'

export class FieldsFactory {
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
