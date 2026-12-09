import * as React from 'react'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { ArrowDown01Icon, ArrowUp01Icon, Tick02Icon } from '@hugeicons/core-free-icons'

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
} satisfies { [Name in IconName]: IconComponent }

const IconRegistryContext = React.createContext<IconRegistry>(defaultIcons)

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

/** Every icon in force here: the default set, or what a provider above put in its place. */
function useIcons(): IconRegistry {
  return React.use(IconRegistryContext)
}

/** The component that draws one name, or nothing when no icon answers to it. */
function useIcon(name: IconName): IconComponent | undefined {
  return useIcons()[name]
}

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

export { createIcon, Icon, IconsProvider, useIcon, useIcons }
