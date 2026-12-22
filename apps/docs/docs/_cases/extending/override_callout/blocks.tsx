import type { CalloutBlock } from '@usebacklit/protocol'
import { builtinBlocks, type BlockProps, type BlockRegistry } from '@usebacklit/ui'

const BuiltinCallout = builtinBlocks.callout

/** Announces danger callouts as live alerts and delegates all other tones to the built-in callout. */
function CalloutBlockOverride(props: BlockProps<CalloutBlock>) {
  if (props.node.tone !== 'danger') {
    return <BuiltinCallout {...props} />
  }

  return (
    <aside
      role="alert"
      data-tone="danger"
      style={{ borderLeft: '4px solid var(--tone)' }}
      className="flex flex-col gap-1 rounded-lg bg-(--tone)/10 px-4 py-3 text-sm"
    >
      <p className="font-semibold text-(--tone-foreground)">{props.node.title}</p>
      {props.node.description && <p className="text-foreground/80">{props.node.description}</p>}
    </aside>
  )
}

export const blocks = {
  callout: CalloutBlockOverride,
} satisfies BlockRegistry
