import type React from 'react'

import { useRefresh, type RefreshTarget } from '../../src/main.ts'

/** Button that calls `useRefresh()` with `target` when clicked. */
export function RefreshButton({
  label,
  target,
}: {
  label: string
  target?: RefreshTarget
}): React.ReactElement {
  const refresh = useRefresh()
  return (
    <button type="button" onClick={() => void refresh(target)}>
      {label}
    </button>
  )
}
