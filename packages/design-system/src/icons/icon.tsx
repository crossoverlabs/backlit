import * as React from 'react'

import { useIcon, type IconName, type IconProps } from './registry.tsx'

/**
 * Render the registered icon. Apps can supply a partial icon set because
 * missing icons render nothing.
 */
function Icon({ name, ...props }: IconProps & { name: IconName }): React.ReactElement | null {
  const IconComponent = useIcon(name)

  /*
   * The registry returns an existing component. Using createElement avoids
   * a compiler warning about defining a new component during render.
   */
  return IconComponent ? React.createElement(IconComponent, props) : null
}

export { Icon }
