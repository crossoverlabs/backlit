import type { BooleanField } from '@usebacklit/protocol'
import { builtinComponents, type ComponentRegistry, type FieldValueProps } from '@usebacklit/ui'

const BuiltinBooleanSummary = builtinComponents.booleanSummary

/** Renders the `dot` variant, and delegates `check` and `badge` to the built-in component. */
function BooleanSummary(props: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>) {
  if (props.field.variant !== 'dot') {
    return <BuiltinBooleanSummary {...props} />
  }

  if (props.value === null || props.value === undefined) {
    return null
  }

  return (
    <span
      role="img"
      aria-label={props.value === true ? 'Yes' : 'No'}
      data-tone={props.value === true ? 'success' : 'neutral'}
      style={{
        display: 'inline-block',
        width: 8,
        height: 8,
        borderRadius: 9999,
        background: 'var(--tone)',
      }}
    />
  )
}

export const components = {
  booleanSummary: BooleanSummary,
} satisfies ComponentRegistry
