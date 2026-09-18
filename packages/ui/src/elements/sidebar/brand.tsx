/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import {
  cn,
  Icon,
  useTheme,
  SidebarMenu,
  DropdownMenu,
  type Theme,
  SidebarMenuItem,
  DropdownMenuItem,
  SidebarMenuButton,
  DropdownMenuGroup,
  DropdownMenuLabel,
  SidebarMenuSkeleton,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSegmentedRadioItem,
  DropdownMenuSegmentedRadioGroup,
} from '@backlit/shadcn-design-system'
import { useManifest } from '../../hooks.ts'
import { useBacklit } from '../../context.ts'
import { getAreaAddress } from '../../utils.ts'

/** The colour modes of the Theme row, in the order the control shows them. */
const THEME_MODES: { value: Theme; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: 'theme-light' },
  { value: 'dark', label: 'Dark', icon: 'theme-dark' },
  { value: 'system', label: 'System', icon: 'theme-system' },
]

/**
 * The areas a person can open from the current one ([[0185]]).
 *
 * An item opens an address and holds no selection, so it is a plain menu item
 * drawn as a link. The current area is not listed, and an area with no address
 * is not listed. The group and its separator are absent when no area remains.
 *
 * The group has no label. An area is a term of the app definition, and a
 * person reads the item as a place to open, for example "Settings".
 *
 * An area that declared an icon shows it before the label. The icon is an
 * icon of the application, so it comes from the registry of the context, the
 * same as the icon of a navigation entry.
 */
function BrandMenuAreas({ area }: { area?: string }): React.ReactElement | null {
  const { data: manifest } = useManifest()
  const { icons, link: Link } = useBacklit()

  const others = Object.entries(manifest?.areas ?? {}).flatMap(([key, declared]) => {
    const address = getAreaAddress(declared)
    return key === area || address === undefined ? [] : [{ key, declared, address }]
  })
  if (others.length === 0) {
    return null
  }

  return (
    <>
      <DropdownMenuGroup>
        {others.map(({ key, declared, address }) => {
          const AreaIcon = declared.icon ? icons[declared.icon] : undefined
          return (
            <DropdownMenuItem
              key={key}
              render={<Link resource={address.resource} view={address.view} />}
            >
              {AreaIcon ? <AreaIcon /> : null}
              {declared.label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
    </>
  )
}

/**
 * The colour mode of the page ([[0185]]), as one row: the name of the setting,
 * then a segmented control with one icon for each mode. The three values
 * exclude each other and the control shows which one is active, so it is a
 * radio group. The label of the row gives the group its name, and each icon
 * has the name of its mode as its label.
 */
function BrandMenuTheme(): React.ReactElement {
  const { theme, setTheme } = useTheme()

  return (
    <DropdownMenuGroup className="flex items-center justify-between gap-4 py-0.5 pr-0.5 pl-1.5">
      <DropdownMenuLabel className="flex items-center gap-1.5 p-0 text-sm font-normal text-foreground">
        <Icon name="theme" className="size-4 shrink-0" />
        Theme
      </DropdownMenuLabel>
      <DropdownMenuSegmentedRadioGroup
        value={theme}
        onValueChange={(value) => {
          const mode = THEME_MODES.find((candidate) => candidate.value === value)
          if (mode) {
            setTheme(mode.value)
          }
        }}
      >
        {THEME_MODES.map((mode) => (
          <DropdownMenuSegmentedRadioItem
            key={mode.value}
            value={mode.value}
            aria-label={mode.label}
          >
            <Icon name={mode.icon} />
          </DropdownMenuSegmentedRadioItem>
        ))}
      </DropdownMenuSegmentedRadioGroup>
    </DropdownMenuGroup>
  )
}

/**
 * The logo of the app. An app that gave a second file for the dark colour mode
 * gets two images, and the colour mode of the page shows one of them. The
 * selection is CSS and not a read of the theme, so the correct file shows
 * before React runs, and the row does not require a theme provider.
 */
function BrandLogo({
  logo,
  logoDark,
  alt,
  className,
  style,
}: {
  logo: string
  logoDark?: string
  alt: string
  className: string
  style: React.CSSProperties
}): React.ReactElement {
  if (logoDark === undefined) {
    return <img alt={alt} className={className} src={logo} style={style} />
  }

  return (
    <>
      <img alt={alt} className={cn(className, 'dark:hidden')} src={logo} style={style} />
      <img alt={alt} className={cn(className, 'not-dark:hidden')} src={logoDark} style={style} />
    </>
  )
}

/**
 * The brand row as the trigger of the brand menu ([[0185]]), composed as the
 * sidebar story composes it. The children are what the row shows: the logo,
 * the name, or the two.
 */
function BrandMenu({
  area,
  className,
  buttonClassName,
  children,
}: {
  area?: string
  className: string
  buttonClassName?: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <SidebarMenu className={className}>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                render={<button type="button" />}
                className={cn(
                  'data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground',
                  buttonClassName
                )}
              />
            }
          >
            {children}
            <Icon name="caret-down" className="size-3.5 shrink-0 opacity-70" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56 rounded-lg"
            align="start"
            side="bottom"
            sideOffset={4}
          >
            <BrandMenuAreas {...(area && { area })} />
            <BrandMenuTheme />
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

/**
 * The app's name and logo, taken from the preferences it declared on the server.
 * Both are optional, and an app that set neither gets nothing here rather than a
 * placeholder name.
 *
 * The row is a menu button of size `lg`, which is how the sidebar story composes
 * a brand row. The button is what makes the row answer to the icon rail: it
 * squares itself and hides the name when the sidebar collapses. The row is the
 * trigger of the brand menu ([[0185]]), which lists the other areas and the
 * colour modes. `area` is the current area, which the menu does not list.
 *
 * It checks whether the manifest is still loading rather than only reading the
 * preferences, because an app with no name set and a manifest that has not
 * arrived both look like empty preferences — and only one of them should hold
 * space for something about to appear.
 *
 * The logo is whatever URL the app gave and is served by the host; it is
 * only constrained to a row-sized box here. When a name is shown beside it the
 * logo is decorative and its alt text is empty, so screen readers announce the
 * name once. With no name, the logo is what identifies the app and is labelled.
 *
 * `logoVariant` says what the image is. A mark is a square that stands beside
 * the name. A wordmark holds the name already, so the row draws the image
 * alone and the title becomes the text of the image.
 *
 * `logoHeight` is how tall the image is drawn, because one height does not
 * suit every file: a wordmark with its own margin needs more than one that is
 * trimmed. A row that is not tall enough for the value grows to hold it.
 */
export function BacklitBrand({ area }: { area?: string } = {}): React.ReactElement | null {
  const { data: manifest, isPending } = useManifest()

  if (isPending) {
    return (
      <SidebarMenu className="min-w-0 flex-1">
        <SidebarMenuItem>
          <SidebarMenuSkeleton showIcon />
        </SidebarMenuItem>
      </SidebarMenu>
    )
  }

  const {
    title,
    logo,
    logoDark,
    logoVariant = 'mark',
    logoHeight = 32,
  } = manifest?.preferences ?? {}
  if (!title && !logo) {
    return null
  }

  /*
   * A wordmark carries the name in the image, so no text stands beside it and
   * the image keeps its own width. The rail of a collapsed sidebar is the
   * width of one icon, and a wide image does not fit it, so the row is not
   * drawn there. An app that wants a mark on the rail declares a mark.
   */
  if (logo !== undefined && logoVariant === 'wordmark') {
    return (
      <BrandMenu
        {...(area && { area })}
        className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden"
        buttonClassName="h-auto min-h-12"
      >
        <BrandLogo
          alt={title ?? 'App logo'}
          className="w-auto max-w-full object-contain"
          logo={logo}
          {...(logoDark && { logoDark })}
          style={{ height: logoHeight }}
        />
      </BrandMenu>
    )
  }

  return (
    <BrandMenu {...(area && { area })} className="min-w-0 flex-1">
      {logo ? (
        <BrandLogo
          alt={title ? '' : 'App logo'}
          className="shrink-0 rounded-lg object-contain"
          logo={logo}
          {...(logoDark && { logoDark })}
          style={{ height: logoHeight, width: logoHeight }}
        />
      ) : null}
      {title ? <span className="truncate font-heading font-semibold">{title}</span> : null}
    </BrandMenu>
  )
}
