import type * as React from 'react'

import { IconRegistryContext, type IconRegistry } from './registry.tsx'

/**
 * Gives every component below it the icons to draw with.
 *
 * The context holds the default set, so a component outside a provider still
 * draws. A provider is how an application adds its own icons, or replaces the
 * set with another family.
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
