import type { Node } from '@usebacklit/protocol'
import { useAction } from '@usebacklit/ui-core'
import { Button } from '@usebacklit/design-system'
import { createRouter } from '@usebacklit/foundation' // expect: no-restricted-imports

export function TableBlock({ node }: { node: Node }) {
  const action = useAction(node)
  createRouter()
  return (
    <div className="flex gap-2 text-sm font-bold">
      <Button className="mt-2 flex">{action.label}</Button>
      <Button className="bg-red-500">{action.label}</Button> {/* expect: shadcn/no-restyle, shadcn/no-raw-colors */}
      <Button className="mt-[13px]">{action.label}</Button> {/* expect: shadcn/no-arbitrary-values */}
      <span style={{ color: 'red' }} /> {/* expect: shadcn/no-inline-styles */}
    </div>
  )
}
