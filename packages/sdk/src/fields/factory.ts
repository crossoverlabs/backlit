/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'
import type { NumberDetailVariant, NumberSummaryVariant } from '@usebacklit/protocol'

import { BooleanFieldBuilder } from './boolean.ts'
import { TextFieldBuilder } from './text.ts'
import { NumberFieldBuilder } from './number.ts'
import type {
  BooleanFieldOptions,
  NumberBarMax,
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
   * that format. `bar` in the summary role or the detail role requires
   * `max`, except with `percent`.
   */
  number<
    Name extends string,
    Format extends NumberFieldFormat = undefined,
    Summary extends NumberSummaryVariant | undefined = undefined,
    Detail extends NumberDetailVariant | undefined = undefined,
  >(
    name: Name,
    options?: {
      format?: Format
      summaryVariant?: Summary
      detailVariant?: Detail
    } & NumberFieldOptions<NoInfer<Format>> &
      NumberBarMax<NoInfer<Format>, NoInfer<Summary>, NoInfer<Detail>>
  ) {
    return new NumberFieldBuilder<Name, unknown, Format>(name, options)
  }
}

/** The field builders, and where a host's own fields are added. */
export const fields = new FieldsFactory()
