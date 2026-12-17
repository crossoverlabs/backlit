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
 * What an icon component receives.
 *
 * It is the few props a component of this package gives an icon, and not the
 * full set of an `svg`. A wide type would tie the registry to one family: each
 * family types its own props its own way, and a prop that one of them declares
 * differently would refuse the other.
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
 * The names of the interface icons: the icons that a component draws by its
 * name. Each key is a name, and its value is the same name.
 *
 * A name says what the icon is for and not what it looks like: `close`, not
 * `x`, and `sort-ascending`, not `arrow-up`. A name that says the job can be
 * answered by any icon family, which is what lets an application replace the
 * whole set with another one.
 *
 * The interface is open. An application adds a name by module augmentation of
 * the package that it imports the interface from:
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

/** The name of an interface icon. A name that `IconNames` does not declare is refused. */
export type IconName = keyof IconNames

/**
 * The icons a component can ask for, keyed by the name it asks with. A
 * registry gives an icon for some of the names, or for each of them.
 */
export type IconRegistry = { [Name in IconName]?: IconComponent }

/**
 * The width of the line of an icon, on the 24 unit grid of Hugeicons. At the
 * usual 16px size the line is 1px. This is the weight of the regular text
 * next to the icon.
 */
const ICON_STROKE_WIDTH = 1.5

/**
 * Makes an icon component from a Hugeicons icon, with the stroke width of the
 * design system. An application uses it to add the icons of its own
 * navigation to the registry.
 */
function createIcon(icon: IconSvgElement): IconComponent {
  function HugeIcon(props: IconProps): React.ReactElement {
    return <HugeiconsIcon icon={icon} strokeWidth={ICON_STROKE_WIDTH} {...props} />
  }

  return HugeIcon
}

/**
 * The icons the design system and the renderer draw, from Hugeicons.
 *
 * It holds the icons these two packages need and nothing else. An icon an
 * application draws — one for each entry of its navigation — is added by the
 * application, which keeps every icon out of the bundle except the ones that
 * are used. It gives an icon for each name that this package declares in
 * `IconNames`.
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

/**
 * The icons in force for the components below it. `IconsProvider` sets it,
 * and `useIcons` reads it. `src/main.ts` does not export it.
 */
const IconRegistryContext = React.createContext<IconRegistry>(defaultIcons)

/** Every icon in force here: the default set, or what a provider above put in its place. */
function useIcons(): IconRegistry {
  return React.use(IconRegistryContext)
}

/** The component that draws one name, or nothing when no icon answers to it. */
function useIcon(name: IconName): IconComponent | undefined {
  return useIcons()[name]
}

export { createIcon, IconRegistryContext, useIcon, useIcons }
