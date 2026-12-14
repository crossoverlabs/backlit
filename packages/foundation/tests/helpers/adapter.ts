/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { App } from '../../src/main.ts'
import type { AdapterContract } from '../../src/types.ts'

/**
 * An adapter that keeps each `App` that it gets, as a framework adapter keeps
 * the `App` that runs its routes.
 */
export class FakeAdapter implements AdapterContract {
  apps: App[] = []

  attach(app: App) {
    this.apps.push(app)
  }
}
