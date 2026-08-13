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

import type { FieldBuilderContract, HasOptions, Nodeable, RefOptions } from '../../types.ts'
import type { Resource } from '../../resource.ts'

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
 * `FieldBuilderContract<Name>`, or it will not go into a table's columns.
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
   * Defines a ref field: this record points at one on another resource. The
   * declaration is the direction and the display ([[0095]]) — the resource it
   * points at, given as a thunk so `displayKey` compiles against that
   * resource's own field names, and optionally how it shows. Everything else
   * a context does with the relationship rides the hints.
   */
  ref<Name extends string, Target extends Resource<string, readonly FieldBuilderContract<string>[]>>(
    name: Name,
    options: RefOptions<Target>
  ) {
    return new RefFieldBuilder(name, options)
  }

  /**
   * Defines a has field: records on another resource point back at this one.
   * Its declaration reads the same way a ref's does, with the one difference
   * the direction forces — a set of records is never one input, so its input
   * hint is a link or nothing.
   */
  has<Name extends string, Target extends Resource<string, readonly FieldBuilderContract<string>[]>>(
    name: Name,
    options: HasOptions<Target>
  ) {
    return new HasFieldBuilder(name, options)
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
