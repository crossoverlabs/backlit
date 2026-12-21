/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Context } from '@usebacklit/foundation'

import { TO_NODE } from '../../src/symbols.ts'
import type { BlockBuilderContract } from '../../src/types/main.ts'

/**
 * Custom block builder used by tests to prove `BlockBuilderContract` and
 * `BlocksFactory.macro` work for blocks outside Backlit.
 */
export class NoteBlockBuilder implements BlockBuilderContract<{ kind: 'note'; title: string }> {
  #title: string
  #onBuild: ((ctx: Context) => void | Promise<void>) | undefined

  constructor(title: string, onBuild?: (ctx: Context) => void | Promise<void>) {
    this.#title = title
    this.#onBuild = onBuild
  }

  async [TO_NODE](ctx: Context): Promise<{ kind: 'note'; title: string }> {
    if (this.#onBuild !== undefined) {
      await this.#onBuild(ctx)
    }

    return { kind: 'note', title: this.#title }
  }
}
