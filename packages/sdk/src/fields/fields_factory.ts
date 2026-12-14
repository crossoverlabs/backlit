/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'

import { BooleanFieldBuilder } from './boolean_field_builder.ts'
import { TextFieldBuilder } from './text_field_builder.ts'
import { NumberFieldBuilder } from './number_field_builder.ts'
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
   *
   * @param name - The name of the field, which is the key of its value in a record
   * @param options - The options of the field
   *
   * @example
   * ```ts
   * const isPaid = fields.boolean('isPaid', { label: 'Paid' })
   * ```
   */
  boolean<Name extends string>(name: Name, options: BooleanFieldOptions = {}) {
    return new BooleanFieldBuilder(name, options)
  }

  /**
   * Defines a text field.
   *
   * @param name - The name of the field, which is the key of its value in a record
   * @param options - The options of the field
   *
   * @example
   * ```ts
   * const status = fields.text('status', { summaryVariant: 'badge', tone: 'info' })
   * ```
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
   *
   * @param name - The name of the field, which is the key of its value in a record
   * @param options - The format of the field, and the options of that format
   *
   * @example
   * ```ts
   * const total = fields.number('total', { format: 'currency', currency: 'EUR' })
   * ```
   */
  number<Name extends string, Format extends NumberFieldFormat = undefined>(
    name: Name,
    options?: { format?: Format } & NumberFieldOptions<NoInfer<Format>>
  ) {
    return new NumberFieldBuilder<Name, unknown, Format>(name, options)
  }
}

/**
 * The field builders, and where a host's own fields are added.
 */
export const fields = new FieldsFactory()
