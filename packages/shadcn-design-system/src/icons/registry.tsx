import * as React from 'react'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import {
  Alert02Icon,
  ArrowDown01Icon,
  ArrowDown02Icon,
  ArrowDownRight01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  ArrowUp02Icon,
  ArrowUpRight01Icon,
  Calendar03Icon,
  Cancel01Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  ComputerIcon,
  Copy01Icon,
  Delete02Icon,
  FilterHorizontalIcon,
  InformationCircleIcon,
  Loading03Icon,
  LockIcon,
  Moon02Icon,
  MoreHorizontalIcon,
  PaintBoardIcon,
  PlusSignIcon,
  Search01Icon,
  SidebarLeftIcon,
  StarIcon,
  Sun03Icon,
  Tick02Icon,
  UnfoldMoreIcon,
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
 * Every icon a component can ask for, keyed by the name it asks with.
 *
 * A name says what the icon is for and not what it looks like: `close`, not
 * `x`, and `sort-ascending`, not `arrow-up`. A name that says the job can be
 * answered by any icon family, which is what lets an application replace the
 * whole set with another one.
 */
export type IconRegistry = Record<string, IconComponent>

/**
 * The width of the line of an icon, on the 24 unit grid of Hugeicons. At the
 * usual 16px size the line is about 1.3px, a little heavier than the default
 * of the family, so an icon holds its weight next to the text.
 */
const ICON_STROKE_WIDTH = 2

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
 * The star of a rating, filled.
 *
 * The family draws a star as a line only. A filled star fills the shape that
 * the line draws, so it is a name of its own.
 */
function StarFilledIcon(props: IconProps): React.ReactElement {
  return (
    <HugeiconsIcon
      icon={StarIcon}
      strokeWidth={ICON_STROKE_WIDTH}
      {...props}
      className={['[&_path]:fill-current', props.className].filter(Boolean).join(' ')}
    />
  )
}

/**
 * The icons the design system and the renderer draw, from Hugeicons.
 *
 * It holds the icons these two packages need and nothing else. An icon an
 * application draws — one for each entry of its navigation — is added by the
 * application, which keeps every icon out of the bundle except the ones that
 * are used.
 */
export const defaultIcons: IconRegistry = {
  'add': createIcon(PlusSignIcon),
  // The back row of a sidebar that shows an area other than the main one ([[0185]]).
  /* The same picture as `caret-left`, under the name of the job it does here. */
  'back': createIcon(ArrowLeft01Icon),
  'calendar': createIcon(Calendar03Icon),
  'caret-down': createIcon(ArrowDown01Icon),
  'caret-left': createIcon(ArrowLeft01Icon),
  'caret-right': createIcon(ArrowRight01Icon),
  'caret-up': createIcon(ArrowUp01Icon),
  'check': createIcon(Tick02Icon),
  'clock': createIcon(Clock01Icon),
  'close': createIcon(Cancel01Icon),
  // The copy control of an identifier ([[0199]]).
  'copy': createIcon(Copy01Icon),
  'error': createIcon(CancelCircleIcon),
  'filter': createIcon(FilterHorizontalIcon),
  'info': createIcon(InformationCircleIcon),
  'locked': createIcon(LockIcon),
  'missing': createIcon(Search01Icon),
  'more': createIcon(MoreHorizontalIcon),
  'remove': createIcon(Delete02Icon),
  /* The same picture as `missing`, under the name of the other job it does:
     one marks a search control, the other marks an empty result. */
  'search': createIcon(Search01Icon),
  'sidebar': createIcon(SidebarLeftIcon),
  'sort': createIcon(UnfoldMoreIcon),
  'sort-ascending': createIcon(ArrowUp02Icon),
  'sort-descending': createIcon(ArrowDown02Icon),
  'spinner': createIcon(Loading03Icon),
  'star': createIcon(StarIcon),
  'star-filled': StarFilledIcon,
  'success': createIcon(CheckmarkCircle02Icon),
  // The colour mode control of the brand menu, and its three values ([[0185]]).
  'theme': createIcon(PaintBoardIcon),
  'theme-dark': createIcon(Moon02Icon),
  'theme-light': createIcon(Sun03Icon),
  'theme-system': createIcon(ComputerIcon),
  // The two a widget draws for the direction of a change ([[0172]]).
  'trending-down': createIcon(ArrowDownRight01Icon),
  'trending-up': createIcon(ArrowUpRight01Icon),
  'warning': createIcon(Alert02Icon),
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

export { createIcon, Icon, IconsProvider, useIcon, useIcons }
