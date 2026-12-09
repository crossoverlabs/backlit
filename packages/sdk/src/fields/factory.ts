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
  NumberFieldFormat,
  NumberFieldOptions,
  TextFieldOptions,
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
   * that format, and the variants that the format accepts. TypeScript does
   * not infer `Format` through `NumberFieldOptions`, a conditional type, so
   * `format` is also the place where it infers `Format`.
   */
  number<Name extends string, Format extends NumberFieldFormat = undefined>(
    name: Name,
    options?: { format?: Format } & NumberFieldOptions<NoInfer<Format>>
  ) {
    return new NumberFieldBuilder<Name, unknown, Format>(name, options)
  }
}

/** The field builders, and where a host's own fields are added. */
export const fields = new FieldsFactory()
