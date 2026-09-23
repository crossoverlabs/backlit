import * as React from 'react'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CalendarBlankIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpDownIcon,
  CaretUpIcon,
  CheckCircleIcon,
  CheckIcon,
  CircleNotchIcon,
  CopyIcon,
  DotsThreeIcon,
  FunnelIcon,
  InfoIcon,
  LockIcon,
  MagnifyingGlassIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  PlusIcon,
  SidebarIcon,
  StarIcon,
  SunIcon,
  TrashIcon,
  TrendDownIcon,
  TrendUpIcon,
  WarningIcon,
  XCircleIcon,
  XIcon,
} from '@phosphor-icons/react'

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
 * Every icon a component can ask for, keyed by the name it asks with.
 *
 * A name says what the icon is for and not what it looks like: `close`, not
 * `x`, and `sort-ascending`, not `arrow-up`. A name that says the job can be
 * answered by any icon family, which is what lets an application replace the
 * whole set with another one.
 */
export type IconRegistry = Record<string, IconComponent>

/**
 * The star of a rating, filled.
 *
 * A weight is how Phosphor draws a filled star, and a weight is its own idea:
 * another family has no such prop. So the filled star is a name of its own,
 * and the prop stays inside the entry that answers to the name.
 */
function StarFilledIcon(props: IconProps): React.ReactElement {
  return <StarIcon weight="fill" {...props} />
}

/**
 * The icons the design system and the renderer draw, from Phosphor.
 *
 * It holds the icons these two packages need and nothing else. An icon an
 * application draws — one for each entry of its navigation — is added by the
 * application, which keeps every icon out of the bundle except the ones that
 * are used.
 */
export const defaultIcons: IconRegistry = {
  'add': PlusIcon,
  // The back row of a sidebar that shows an area other than the main one ([[0185]]).
  /* The same picture as `caret-left`, under the name of the job it does here. */
  'back': CaretLeftIcon,
  'calendar': CalendarBlankIcon,
  'caret-down': CaretDownIcon,
  'caret-left': CaretLeftIcon,
  'caret-right': CaretRightIcon,
  'caret-up': CaretUpIcon,
  'check': CheckIcon,
  'close': XIcon,
  // The copy control of an identifier ([[0199]]).
  'copy': CopyIcon,
  'error': XCircleIcon,
  'filter': FunnelIcon,
  'info': InfoIcon,
  'locked': LockIcon,
  'missing': MagnifyingGlassIcon,
  'more': DotsThreeIcon,
  'remove': TrashIcon,
  /* The same picture as `missing`, under the name of the other job it does:
     one marks a search control, the other marks an empty result. */
  'search': MagnifyingGlassIcon,
  'sidebar': SidebarIcon,
  'sort': CaretUpDownIcon,
  'sort-ascending': ArrowUpIcon,
  'sort-descending': ArrowDownIcon,
  'spinner': CircleNotchIcon,
  'star': StarIcon,
  'star-filled': StarFilledIcon,
  'success': CheckCircleIcon,
  // The colour mode control of the brand menu, and its three values ([[0185]]).
  'theme': PaletteIcon,
  'theme-dark': MoonIcon,
  'theme-light': SunIcon,
  'theme-system': MonitorIcon,
  // The two a widget draws for the direction of a change ([[0172]]).
  'trending-down': TrendDownIcon,
  'trending-up': TrendUpIcon,
  'warning': WarningIcon,
}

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
function useIcon(name: string): IconComponent | undefined {
  return useIcons()[name]
}

/**
 * Draws the icon of a name.
 *
 * A name with no icon draws nothing, which is what lets a set be replaced in
 * part: an application that answers the names it cares about loses the rest
 * rather than breaking.
 */
function Icon({ name, ...props }: IconProps & { name: string }): React.ReactElement | null {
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

export { Icon, IconsProvider, useIcon, useIcons }
