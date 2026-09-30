import * as React from 'react'
import { Avatar as AvatarPrimitive } from '@base-ui/react/avatar'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

const avatarFallbackColors = [
  'bg-success/10 text-success-foreground',
  'bg-info/10 text-info-foreground',
  'bg-warning/10 text-warning-foreground',
  'bg-destructive/10 text-destructive-foreground',
  'bg-invert/10 text-foreground',
] as const

function getFallbackSeed(children: React.ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children)
  }

  if (Array.isArray(children)) {
    return children.map(getFallbackSeed).join('')
  }

  return 'avatar'
}

function getAvatarFallbackColorClass(seed: string) {
  let hash = 0

  for (let index = 0; index < seed.length; index++) {
    hash = seed.charCodeAt(index) + ((hash << 5) - hash)
  }

  return avatarFallbackColors[Math.abs(hash) % avatarFallbackColors.length]
}

function Avatar({
  className,
  size = 'default',
  ...props
}: AvatarPrimitive.Root.Props & {
  size?: 'default' | 'sm' | 'lg'
}) {
  const variantClasses = getVariantClasses('cn-avatar', { size })
  /* The ring is the foreground at 10%, so it darkens a photo in light mode
     and lightens it in dark mode. shadcn draws it with a blend mode; a blend
     makes the browser composite each avatar with what is below it, and about
     50 avatars in a table with sticky columns made the page stall. */
  const classes = cn(
    'group/avatar relative flex size-8 shrink-0 rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-foreground/10 data-[size=lg]:size-10 data-[size=sm]:size-6',
    className,
    variantClasses
  )

  return <AvatarPrimitive.Root data-slot="avatar" data-size={size} className={classes} {...props} />
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  const variantClasses = getVariantClasses('cn-avatar-image', {})
  const classes = cn('aspect-square size-full rounded-full object-cover', className, variantClasses)

  return <AvatarPrimitive.Image data-slot="avatar-image" className={classes} {...props} />
}

const wideScript = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u

/**
 * Keeps one character of initials in a wide script. A Chinese, Japanese or
 * Korean character is as wide as it is high, so two of them do not fit in
 * a small avatar. The first one stays, which is the family name in the
 * usual order of those names.
 */
function getFallbackText(children: React.ReactNode): React.ReactNode {
  if (typeof children !== 'string' || !wideScript.test(children)) {
    return children
  }

  return Array.from(children.trim())[0] ?? children
}

function AvatarFallback({ className, children, ...props }: AvatarPrimitive.Fallback.Props) {
  const seed = getFallbackSeed(children)
  const colorClass = getAvatarFallbackColorClass(seed)
  const variantClasses = getVariantClasses('cn-avatar-fallback', {})
  const classes = cn(
    'flex size-full items-center justify-center overflow-hidden rounded-full text-xs font-medium whitespace-nowrap group-data-[size=lg]/avatar:text-sm',
    colorClass,
    className,
    variantClasses
  )

  return (
    <AvatarPrimitive.Fallback data-slot="avatar-fallback" className={classes} {...props}>
      {getFallbackText(children)}
    </AvatarPrimitive.Fallback>
  )
}

function AvatarBadge({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-avatar-badge', {})
  const classes = cn(
    'absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground bg-blend-color ring-2 ring-background select-none',
    'group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden',
    'group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2',
    'group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2',
    className,
    variantClasses
  )

  return <span data-slot="avatar-badge" className={classes} {...props} />
}

function AvatarGroup({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-avatar-group', {})
  const classes = cn(
    'group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background',
    className,
    variantClasses
  )

  return <div data-slot="avatar-group" className={classes} {...props} />
}

function AvatarGroupCount({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-avatar-group-count', {})
  const classes = cn(
    'relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3',
    className,
    variantClasses
  )

  return <div data-slot="avatar-group-count" className={classes} {...props} />
}

export { Avatar, AvatarImage, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarBadge }
