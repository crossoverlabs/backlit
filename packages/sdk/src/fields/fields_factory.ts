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
 * The factory behind `fields`. Register a custom builder with a macro such as
 * `FieldsFactory.macro('image', ...)` and declare its type with `declare module
 * '@usebacklit/sdk'`. Each builder must satisfy `FieldBuilderContract<Name>`.
 */
export class FieldsFactory extends Macroable {
  /**
   * Defines a boolean field.
   *
   * @param name - Record key that holds the field value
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
   * @param name - Record key that holds the field value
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
   * Define a number field. The format, such as `integer`, `percent` or
   * `currency`, determines which options and variants are available. TypeScript
   * infers `Format` from `format` because it cannot infer it through the
   * conditional type `NumberFieldOptions`.
   *
   * @param name - Record key that holds the field value
   * @param options - Number format and its options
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
 * Built-in field builders and any custom builders registered on
 * `FieldsFactory`.
 */
export const fields = new FieldsFactory()
