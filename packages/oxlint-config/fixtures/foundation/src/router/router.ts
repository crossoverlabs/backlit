import type { Node } from '@usebacklit/protocol'
import { table } from '@usebacklit/sdk/table' // expect: no-restricted-imports
import type { Button } from '@usebacklit/design-system' // expect: no-restricted-imports
import { E_ROUTE } from '../errors.ts'

export function createRouter() {
  return new Router()
}

export function router() {} // expect: backlit/no-top-level-functions

function normalize(path: string) { // expect: backlit/no-top-level-functions
  return path
}

export { normalize }

export class Router {
  nodes: Node[] = []
  button?: Button
  table = table
  find(path: string): any { // expect: typescript/no-explicit-any
    const node = this.nodes.find((n) => n.kind === path)
    if (!node) {
      throw new E_ROUTE()
    }
    return node.kind!.length // expect: typescript/no-non-null-assertion
  }
}

export class Statics { // expect: typescript/no-extraneous-class
  static a = 1
}
