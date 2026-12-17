/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Build the field node once per block. Pass it to `VALUE_FOR` for each record.
 */
export const NODE_FOR = Symbol.for('nodeFor')

/**
 * Build the value for one record using the role selected by `NODE_FOR`.
 */
export const VALUE_FOR = Symbol.for('valueFor')

/** Carries a field's own name, so a resource can look the field up by it. */
export const FIELD_NAME = Symbol.for('fieldName')

/**
 * Associate the field with its normalized value type so consumers such as form
 * bindings and lookup fields can infer it. The builder never assigns a runtime
 * value to this symbol.
 */
export const FIELD_VALUE = Symbol.for('fieldValue')

/**
 * Specify the record type that `VALUE_FOR` and field callbacks expect.
 * TypeScript checks that a block or relation supplies compatible rows. The
 * builder never assigns a runtime value to this symbol.
 */
export const FIELD_ROW = Symbol.for('fieldRow')
