/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'
import type { EnumOption } from '@backlit/contract'

import type {
  ExtractResourceFieldNames,
  ExtractResourceRecord,
  FieldBuilderContract,
} from '../../types.ts'
import type { Resource } from '../../resource.ts'

import { HasFieldBuilder, type HasFieldOptions } from './has.ts'
import {
  RefFieldBuilder,
  type RefFieldOptions,
  type GetRefFieldValueFor,
  type GetRefFieldCardinalityFor,
} from './ref.ts'
import { GroupFieldBuilder, type GroupFieldOptions } from './group.ts'
import { DateFieldBuilder, type DateFieldOptions } from './date.ts'
import { EnumFieldBuilder, type EnumFieldOptions } from './enum.ts'
import { TextFieldBuilder, type TextFieldOptions } from './text.ts'
import { NumberFieldBuilder, type ExtractNumberFormat, type NumberFieldOptions } from './number.ts'
import { BooleanFieldBuilder, type BooleanFieldOptions } from './boolean.ts'
import { JsonFieldBuilder, type JsonFieldOptions } from './json.ts'
import { ImageFieldBuilder, type ImageFieldOptions } from './image.ts'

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
  text<Name extends string>(name: Name, options: TextFieldOptions = {}) {
    return new TextFieldBuilder(name, options)
  }

  /**
   * Defines a number field. The format the options declare becomes the
   * builder's format, which types what a per-record callback can return
   * ([[0166]]).
   */
  number<Name extends string, const Options extends NumberFieldOptions = {}>(
    name: Name,
    options?: Options
  ): NumberFieldBuilder<Name, unknown, ExtractNumberFormat<Options>> {
    return new NumberFieldBuilder(name, options ?? {})
  }

  /**
   * Defines a boolean field.
   */
  boolean<Name extends string>(name: Name, options: BooleanFieldOptions = {}) {
    return new BooleanFieldBuilder(name, options)
  }

  /**
   * Defines a JSON field: structured data with no fixed shape ([[0201]]).
   */
  json<Name extends string>(name: Name, options: JsonFieldOptions = {}) {
    return new JsonFieldBuilder(name, options)
  }

  /**
   * Defines an image field: an image a record carries, as its URL ([[0202]]).
   */
  image<Name extends string>(name: Name, options: ImageFieldOptions = {}) {
    return new ImageFieldBuilder(name, options)
  }

  /**
   * Defines a date field.
   */
  date<Name extends string>(name: Name, options: DateFieldOptions = {}) {
    return new DateFieldBuilder(name, options)
  }

  /**
   * Defines an enum field from the options its value may take. The options are
   * captured as literals, so `getOptionValues()` on the returned builder hands
   * a validator the exact tuple the field declares.
   */
  enum<Name extends string, const Choices extends readonly EnumOption[]>(
    name: Name,
    choices: Choices,
    options: EnumFieldOptions = {}
  ) {
    return new EnumFieldBuilder(name, choices, options)
  }

  /**
   * Defines a ref field: this record points at one on another resource.
   * The declaration is the direction and the display ([[0095]], [[0130]])
   * — the resource it points at, given as a thunk for the import-cycle
   * case, and the field the relationship displays through: a name that
   * compiles against that resource's own fields, or a field instance
   * from it, a group included.
   */
  ref<
    Name extends string,
    Target extends Resource<string, readonly FieldBuilderContract<string, unknown, never>[]>,
    const Options extends RefFieldOptions<
      unknown,
      ExtractResourceRecord<Target>,
      ExtractResourceFieldNames<Target>
    > & {
      display:
        | ExtractResourceFieldNames<Target>
        | FieldBuilderContract<string, unknown, ExtractResourceRecord<Target>>
    },
  >(name: Name, to: () => Target, options: Options) {
    return new RefFieldBuilder<
      Name,
      GetRefFieldValueFor<Options>,
      GetRefFieldCardinalityFor<Options>,
      ExtractResourceRecord<Target>
    >(name, to, options)
  }

  /**
   * Defines a has field: records on another resource point back at this
   * one. Its declaration reads the same way a ref's does, with the one
   * difference the direction forces — a set of records is never one
   * input.
   */
  has<
    Name extends string,
    Target extends Resource<string, readonly FieldBuilderContract<string, unknown, never>[]>,
  >(
    name: Name,
    of: () => Target,
    options: HasFieldOptions<ExtractResourceRecord<Target>, ExtractResourceFieldNames<Target>> & {
      display:
        | ExtractResourceFieldNames<Target>
        | FieldBuilderContract<string, unknown, ExtractResourceRecord<Target>>
    }
  ) {
    return new HasFieldBuilder<Name, ExtractResourceRecord<Target>>(name, of, options)
  }

  /**
   * Defines a group from the fields that together are one property.
   */
  group<Name extends string>(
    name: Name,
    fields: FieldBuilderContract<string, unknown, never>[],
    options: GroupFieldOptions = {}
  ) {
    return new GroupFieldBuilder(name, fields, options)
  }
}

/** The field builders, and where a host's own fields are added. */
export const fields = new FieldsFactory()
