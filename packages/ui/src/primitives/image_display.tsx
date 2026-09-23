/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { ImageField } from '@backlit/contract'
import { Avatar, AvatarFallback, AvatarImage, Thumbnail } from '@backlit/shadcn-design-system'

import { isImageAltValue } from '../utils.ts'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Renders an image field by its variant ([[0202]]): a square thumbnail by
 * default, or a round avatar. The alternative text is read from the value
 * when the record carries one, and from the node when it does not.
 *
 * An avatar with no URL draws the avatar's fallback, so a person with no photo
 * still has a place in a list. A thumbnail with no URL draws nothing.
 */
export function ImageDisplay({ field, value }: FieldPrimitiveProps<ImageField>): React.ReactNode {
  const withAlt = isImageAltValue(value) ? value : undefined
  const url = withAlt ? withAlt.value : typeof value === 'string' ? value : undefined
  const alt = withAlt?.alt ?? field.alt ?? ''

  if (field.displayVariant === 'avatar') {
    return (
      <Avatar>
        {url !== undefined && <AvatarImage src={url} alt={alt} />}
        <AvatarFallback />
      </Avatar>
    )
  }

  return url === undefined ? '' : <Thumbnail src={url} alt={alt} />
}
