/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Thrown when a component that reads the Backlit context renders outside a
 * `<BacklitProvider>`. Extends `Error` directly because `@poppinss/exception`
 * depends on Node’s `util` module.
 */
export class E_MISSING_BACKLIT_PROVIDER extends Error {
  readonly code: string = 'E_MISSING_BACKLIT_PROVIDER'

  constructor() {
    super('No Backlit context. Wrap the tree in <BacklitProvider>.')
    this.name = 'E_MISSING_BACKLIT_PROVIDER'
  }
}
