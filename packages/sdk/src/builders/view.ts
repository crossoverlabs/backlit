/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TableNode, ViewNode } from '@backlit/contract'
import type { Nodeable } from '../types.ts'
import { TO_NODE } from '../symbols.ts'

export class ViewBuilder implements Nodeable<ViewNode> {
  #id: string
  #content: Nodeable<TableNode>[] = []

  static create(id: string) {
    return new ViewBuilder(id)
  }

  constructor(id: string) {
    this.#id = id
  }

  useContent(nodes: Nodeable<TableNode>[]) {
    this.#content = nodes
    return this
  }

  [TO_NODE]() {
    return {
      kind: 'view',
      id: this.#id,
      slots: {
        content: this.#content.map((node) => node[TO_NODE]()),
      },
    } satisfies ViewNode
  }
}

export function view(id: string) {
  return ViewBuilder.create(id)
}
