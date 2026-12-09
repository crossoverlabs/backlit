/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberFileSizeInputUnit, NumberFileSizeOptions } from '@usebacklit/protocol'

import type { NumberScale } from '../number_scale.ts'

/** The power of 1000, or of 1024 with `binary`, of each unit that a file size edits in. */
const POWERS: Record<NumberFileSizeInputUnit, number> = {
  kilobyte: 1,
  megabyte: 2,
  gigabyte: 3,
  terabyte: 4,
}

/**
 * The unit that the input of a file size edits in, such as `megabyte`. The
 * form holds bytes, and the input shows the number in this unit: 25,000,000
 * bytes is 25 in a `megabyte` input, and 26,214,400 bytes with `binary`. The
 * value and the limits convert, and `step` stays in this unit.
 */
export class FileSizeInputUnit implements NumberScale {
  #name: NumberFileSizeInputUnit
  #bytes: number

  private constructor(name: NumberFileSizeInputUnit, binary: boolean | undefined) {
    this.#name = name
    this.#bytes = (binary === true ? 1024 : 1000) ** POWERS[name]
  }

  /**
   * The input unit of a field, `megabyte` when the field has none, or
   * `undefined` when the field names a unit that a file size does not edit
   * in, such as `byte`. The type of the field allows only the units of a
   * file size, and the check guards the data that the server sends.
   */
  static fromField(
    field: Pick<NumberFileSizeOptions, 'inputUnit' | 'binary'>
  ): FileSizeInputUnit | undefined {
    const name = field.inputUnit ?? 'megabyte'
    if (!Object.hasOwn(POWERS, name)) {
      return undefined
    }
    return new FileSizeInputUnit(name, field.binary)
  }

  /** The default input unit, `megabyte`, with the base of the field. */
  static fallback(field: Pick<NumberFileSizeOptions, 'binary'>): FileSizeInputUnit {
    return new FileSizeInputUnit('megabyte', field.binary)
  }

  /** The bytes in the form as the number that the input shows. */
  toShown(bytes: number | null): number | null {
    return bytes === null ? null : bytes / this.#bytes
  }

  /** The number that the person typed as whole bytes for the form. */
  toValue(shown: number | null): number | null {
    return shown === null ? null : Math.round(shown * this.#bytes)
  }

  /** A limit of the field, in bytes, in this unit. */
  toLimit(bytes: number | undefined): number | undefined {
    return bytes === undefined ? undefined : bytes / this.#bytes
  }

  /**
   * The short label of the unit, on the side where the locale puts it:
   * `{ suffix: 'MB' }` for `megabyte` in en.
   */
  marker(): { prefix: string } | { suffix: string } {
    const parts = new Intl.NumberFormat(undefined, {
      style: 'unit',
      unit: this.#name,
      unitDisplay: 'short',
    }).formatToParts(1)
    const label = parts.find((part) => part.type === 'unit')?.value ?? this.#name
    const labelIndex = parts.findIndex((part) => part.type === 'unit')
    const numberIndex = parts.findIndex((part) => part.type === 'integer')

    return labelIndex < numberIndex ? { prefix: label } : { suffix: label }
  }
}
