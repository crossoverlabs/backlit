import * as React from 'react'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import {
  Alert02Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  FileNotFoundIcon,
  PanelLeftIcon,
  Tick02Icon,
  WifiOff01Icon,
} from '@hugeicons/core-free-icons'

/**
 * Limit icon props to those the components actually pass. Icon libraries
 * disagree on some SVG prop types, so requiring every SVG prop would prevent
 * otherwise compatible libraries from sharing a registry.
 */
export type IconProps = {
  'className'?: string | undefined
  'style'?: React.CSSProperties | undefined
  'aria-hidden'?: boolean | 'true' | 'false' | undefined
  'data-slot'?: string | undefined
}

/** A component that draws one icon. */
export type IconComponent = React.ComponentType<IconProps>

/**
 * Map each icon name to itself. Use names that describe the action, such as
 * `close` and `sort-ascending`, so applications can switch icon libraries
 * without changing the names.
 *
 * Add names through module augmentation in the package that exports this
 * interface.
 *
 * ```ts
 * declare module '@usebacklit/design-system' {
 *   interface IconNames {
 *     logo: 'logo'
 *   }
 * }
 * ```
 */
export interface IconNames {
  'check': 'check'
  'chevron-up': 'chevron-up'
  'chevron-down': 'chevron-down'
  'warning': 'warning'
  'not-found': 'not-found'
  'offline': 'offline'
  'sidebar': 'sidebar'
}

/** A name declared in `IconNames`. */
export type IconName = keyof IconNames

/** Map some or all registered icon names to their components. */
export type IconRegistry = { [Name in IconName]?: IconComponent }

/**
 * Set the stroke width on the 24-unit Hugeicons grid so a 16px icon has a 1px
 * stroke, matching regular text.
 */
const ICON_STROKE_WIDTH = 1.5

/**
 * Wrap a Hugeicons icon with the design system’s stroke width before adding it
 * to the registry.
 */
function createIcon(icon: IconSvgElement): IconComponent {
  function HugeIcon(props: IconProps): React.ReactElement {
    return <HugeiconsIcon icon={icon} strokeWidth={ICON_STROKE_WIDTH} {...props} />
  }

  return HugeIcon
}

/**
 * Include only the Hugeicons used by the design system and renderer.
 * Applications register their own navigation icons so unused icons stay out of
 * the bundle. Every built-in name in `IconNames` has a default icon.
 */
export const defaultIcons = {
  'check': createIcon(Tick02Icon),
  'chevron-up': createIcon(ArrowUp01Icon),
  'chevron-down': createIcon(ArrowDown01Icon),
  'warning': createIcon(Alert02Icon),
  'not-found': createIcon(FileNotFoundIcon),
  'offline': createIcon(WifiOff01Icon),
  'sidebar': createIcon(PanelLeftIcon),
} satisfies { [Name in IconName]: IconComponent }

/** Internal context shared by `IconsProvider` and `useIcons`. */
const IconRegistryContext = React.createContext<IconRegistry>(defaultIcons)

/** Return the nearest provider’s registry or the default icons. */
function useIcons(): IconRegistry {
  return React.use(IconRegistryContext)
}

/** Look up an icon component by name in the current registry. */
function useIcon(name: IconName): IconComponent | undefined {
  return useIcons()[name]
}

export { createIcon, IconRegistryContext, useIcon, useIcons }
