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
  #title?: string
  #description?: string
  #content: Nodeable<TableNode>[] = []

  static create(id: string) {
    return new ViewBuilder(id)
  }

  constructor(id: string) {
    this.#id = id
  }

  useTitle(title: string) {
    this.#title = title
    return this
  }

  useDescription(description: string) {
    this.#description = description
    return this
  }

  useContent(nodes: Nodeable<TableNode>[]) {
    this.#content = nodes
    return this
  }

  [TO_NODE]() {
    return {
      kind: 'view',
      id: this.#id,
      ...(this.#title !== undefined && { title: this.#title }),
      ...(this.#description !== undefined && { description: this.#description }),
      slots: {
        content: this.#content.map((node) => node[TO_NODE]()),
      },
    } satisfies ViewNode
  }
}

export function view(id: string) {
  return ViewBuilder.create(id)
}
