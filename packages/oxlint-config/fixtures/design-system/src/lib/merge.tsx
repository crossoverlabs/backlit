import type { Node } from '@usebacklit/protocol' // expect: no-restricted-imports

export function Plain({ node }: { node: Node }) {
  return <div>{node.kind}</div>
}
