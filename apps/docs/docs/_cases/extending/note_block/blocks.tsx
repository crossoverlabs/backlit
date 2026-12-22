import { Slot, type BlockProps, type BlockRegistry } from '@usebacklit/ui'

import type { NoteBlock } from './protocol.ts'

/** Renders a custom `note` block and any nested child blocks via `<Slot>`. */
function NoteBlockComponent({ node }: BlockProps<NoteBlock>) {
  return (
    <section
      data-tone={node.tone ?? 'neutral'}
      className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-sm"
    >
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full bg-(--tone)" aria-hidden="true" />
        <h3 className="font-medium text-foreground">{node.title}</h3>
      </div>
      {node.body && <p className="text-muted-foreground">{node.body}</p>}
      {node.slots?.content && (
        <div className="mt-1 space-y-2">
          <Slot nodes={node.slots.content} />
        </div>
      )}
    </section>
  )
}

export const blocks = {
  note: NoteBlockComponent,
} satisfies BlockRegistry
