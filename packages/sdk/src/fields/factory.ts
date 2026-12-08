/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'

import { BooleanFieldBuilder } from './boolean.ts'
import { TextFieldBuilder } from './text.ts'
import { NumberFieldBuilder } from './number.ts'
import type {
  BooleanFieldOptions,
  NumberBarMax,
  NumberFieldFormat,
  NumberSliderRange,
  NumberFieldOptions,
  TextFieldOptions,
  GetFieldRoleOptionsFor,
} from '../types/main.ts'

/**
 * The factory behind the `fields` export. The built-in kinds are the methods
 * below.
 *
 * It is macroable, so a host can add a builder for its own field kind with
 * `FieldsFactory.macro('image', ...)` and declare the method's type through
 * `declare module '@usebacklit/sdk'`. Whatever it adds still has to satisfy
 * `FieldBuilderContract<Name>`.
 */
export class FieldsFactory extends Macroable {
  /**
   * Defines a boolean field.
   */
  boolean<Name extends string>(name: Name, options: BooleanFieldOptions = {}) {
    return new BooleanFieldBuilder(name, options)
  }

  /**
   * Defines a text field.
   */
  text<Name extends string>(name: Name, options: TextFieldOptions = {}) {
    return new TextFieldBuilder(name, options)
  }

  /**
   * Defines a number field. `format` says what the number is, such as
   * `integer`, `percent` or `currency`. The other options are the options of
   * that format. `bar` in any role requires `max`, and `slider` requires
   * `min` and `max`, except with `percent`. `Variant` is the union of the
   * variants that the options give, in each role of the number kind, the
   * roles that an app adds too.
   */
  number<
    Name extends string,
    Format extends NumberFieldFormat = undefined,
    Variant extends string = never,
  >(
    name: Name,
    options?: { format?: Format } & {
      [Option in keyof GetFieldRoleOptionsFor<'number'>]?: Variant
    } & NumberFieldOptions<NoInfer<Format>> &
      NumberBarMax<NoInfer<Format>, NoInfer<Variant>> &
      NumberSliderRange<NoInfer<Format>, NoInfer<Variant>>
  ) {
    return new NumberFieldBuilder<Name, unknown, Format>(name, options)
  }
}

/** The field builders, and where a host's own fields are added. */
export const fields = new FieldsFactory()
