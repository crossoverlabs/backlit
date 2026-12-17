import type * as React from 'react'

import { IconRegistryContext, type IconRegistry } from './registry.tsx'

/**
 * Supply an icon registry to descendant components. Outside a provider,
 * components use the default registry. The supplied registry replaces the entire
 * default set. Include any default icons you want to keep.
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
