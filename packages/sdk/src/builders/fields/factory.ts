/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'
import type { EnumOption, Field } from '@backlit/contract'

import type { Nodeable, RefTargetInput, RelationTargetInput } from '../../types.ts'

import { HasFieldBuilder } from './has.ts'
import { RefFieldBuilder } from './ref.ts'
import { GroupFieldBuilder } from './group.ts'
import { DateFieldBuilder } from './date.ts'
import { EnumFieldBuilder } from './enum.ts'
import { TextFieldBuilder } from './text.ts'
import { NumberFieldBuilder } from './number.ts'
import { BooleanFieldBuilder } from './boolean.ts'

/**
 * The factory behind the `fields` export. The built-in kinds are the methods
 * below.
 *
 * It is macroable, so a host can add a builder for its own field kind with
 * `FieldsFactory.macro('image', ...)` and declare the method's type through
 * `declare module '@backlit/sdk'`. Whatever it adds still has to satisfy
 * `FieldBuilder<Name>`, or it will not go into a table's columns.
 */
export class FieldsFactory extends Macroable {
  /**
   * Defines a text field.
   */
  text<Name extends string>(name: Name) {
    return new TextFieldBuilder(name)
  }

  /**
   * Defines a number field.
   */
  number<Name extends string>(name: Name) {
    return new NumberFieldBuilder(name)
  }

  /**
   * Defines a boolean field.
   */
  boolean<Name extends string>(name: Name) {
    return new BooleanFieldBuilder(name)
  }

  /**
   * Defines a date field.
   */
  date<Name extends string>(name: Name) {
    return new DateFieldBuilder(name)
  }

  /**
   * Defines an enum field from the options its value may take. The options are
   * captured as literals, so `getOptionValues()` on the returned builder hands
   * a validator the exact tuple the field declares.
   */
  enum<Name extends string, const Options extends readonly EnumOption[]>(
    name: Name,
    options: Options
  ) {
    return new EnumFieldBuilder(name, options)
  }

  /**
   * Defines a ref field from the record it points at.
   *
   * The view is the row view one of those records is shown by, and it is passed
   * as the view itself rather than named ([[0093]]). Two things follow: only a
   * view addressed by a row can be given, since a collection view has nothing
   * to do with the id this field carries, and the resource comes from the view
   * rather than being restated beside it.
   */
  ref<Name extends string>(name: Name, target: RefTargetInput) {
    return new RefFieldBuilder(name, target)
  }

  /**
   * Defines a has field from the resource whose records point back here. Its
   * target is read the same way a ref's is.
   */
  has<Name extends string>(name: Name, target: RelationTargetInput) {
    return new HasFieldBuilder(name, target)
  }

  /**
   * Defines a group from the fields that together are one property.
   */
  group<Name extends string>(name: Name, fields: Nodeable<Field>[]) {
    return new GroupFieldBuilder(name, fields)
  }
}

/** The field builders, and where a host's own fields are added. */
export const fields = new FieldsFactory()
