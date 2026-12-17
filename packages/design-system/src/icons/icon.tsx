import * as React from 'react'

import { useIcon, type IconName, type IconProps } from './registry.tsx'

/**
 * Draws the icon of a name.
 *
 * A name with no icon draws nothing, which is what lets a set be replaced in
 * part: an application that answers the names it cares about loses the rest
 * rather than breaking.
 */
function Icon({ name, ...props }: IconProps & { name: IconName }): React.ReactElement | null {
  const drawn = useIcon(name)

  /*
   * The element is made with `createElement` rather than written as a tag.
   * A tag whose name is a variable reads to the compiler as a component made
   * while rendering, which it warns about because such a component loses its
   * state on each render. This one is looked up in the registry and is the
   * same component for as long as the registry holds it.
   */
  return drawn ? React.createElement(drawn, props) : null
}

export { Icon }
