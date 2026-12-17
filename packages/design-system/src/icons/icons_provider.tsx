import type * as React from 'react'

import { IconRegistryContext, type IconRegistry } from './registry.tsx'

/**
 * Supply an icon registry to descendant components. Outside a provider,
 * components use the default registry. Applications can add icons or replace the
 * entire set.
 */
function IconsProvider({
  icons,
  children,
}: {
  icons: IconRegistry
  children: React.ReactNode
}): React.ReactElement {
  return <IconRegistryContext value={icons}>{children}</IconRegistryContext>
}

export { IconsProvider }
