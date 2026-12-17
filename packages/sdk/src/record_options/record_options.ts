/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Apply `configure` callbacks to each record in registration order. If multiple
 * callbacks set an option, the last defined value wins.
 */
export class RecordOptions<Row, Options extends object> {
  /**
   * Callbacks in registration order.
   */
  #callbacks: ((row: Row) => Options)[]

  /**
   * @param callbacks - Callbacks in registration order
   *
   * @example
   * ```ts
   * const recordOptions = new RecordOptions<Order, TextFieldRecordOptions>()
   * ```
   */
  constructor(callbacks: ((row: Row) => Options)[] = []) {
    this.#callbacks = callbacks
  }

  /**
   * Return a copy with the new callback appended. Rows must also satisfy the
   * new callback’s `NextRow` requirements.
   *
   * @param callback - Returns options for one record
   *
   * @example
   * ```ts
   * const next = recordOptions.with((order: Order) => ({ tone: 'danger' }))
   * ```
   */
  with<NextRow>(callback: (row: NextRow) => Options): RecordOptions<Row & NextRow, Options> {
    return new RecordOptions<Row & NextRow, Options>([...this.#callbacks, callback])
  }

  /**
   * A copy with the same callbacks.
   *
   * @example
   * ```ts
   * const copy = recordOptions.clone()
   * ```
   */
  clone(): RecordOptions<Row, Options> {
    return new RecordOptions([...this.#callbacks])
  }

  /**
   * Merge the options returned for this row in registration order, skipping
   * `undefined` values.
   *
   * @param row - Record to compute options for
   *
   * @example
   * ```ts
   * const { tone } = recordOptions.forRow(order)
   * ```
   */
  forRow(row: Row): Partial<Options> {
    const merged: Record<string, unknown> = {}
    this.#callbacks.forEach((callback) => {
      Object.entries(callback(row)).forEach(([option, value]) => {
        /**
         * An undefined option leaves any earlier value intact.
         */
        if (value === undefined) {
          return
        }

        merged[option] = value
      })
    })
    return merged as Partial<Options>
  }
}
