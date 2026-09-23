import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

type ThumbnailProps = Omit<React.ComponentProps<'img'>, 'src' | 'alt'> & {
  src: string
  /** The alternative text. Empty marks the image as decorative. */
  alt?: string | undefined
  size?: 'default' | 'sm' | 'lg'
}

/**
 * A small square image, such as a product photo in a list. It has the sizes
 * of the avatar, so the two line up in one column.
 *
 * An image that fails to load leaves the muted square in its place, so the
 * row keeps its shape and does not show the browser's broken image.
 */
function Thumbnail({ src, alt = '', size = 'default', className, ...props }: ThumbnailProps) {
  const [failed, setFailed] = React.useState(false)
  const variantClasses = getVariantClasses('cn-thumbnail', { size })
  const classes = cn(
    'block size-8 shrink-0 rounded-md border border-border bg-muted object-cover data-[size=lg]:size-10 data-[size=sm]:size-6',
    className,
    variantClasses
  )

  if (failed) {
    return (
      <span
        data-slot="thumbnail"
        data-size={size}
        role="img"
        aria-label={alt}
        className={classes}
      />
    )
  }

  return (
    <img
      data-slot="thumbnail"
      data-size={size}
      src={src}
      alt={alt}
      loading="lazy"
      className={classes}
      onError={() => setFailed(true)}
      {...props}
    />
  )
}

export { Thumbnail }
