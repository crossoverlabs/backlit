/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

/**
 * The ways of showing an image ([[0202]]). `thumbnail` draws a square and is
 * the default. `avatar` draws a circle.
 */
export interface ImageDisplayVariants {
  thumbnail: 'thumbnail'
  avatar: 'avatar'
}

export type ImageDisplayVariant = ImageDisplayVariants[keyof ImageDisplayVariants]

/**
 * The data half of an image whose alternative text is not on the node
 * ([[0132]]): the URL with the text of this record beside it. When the node
 * carries the text, values are plain URLs instead.
 */
export type ImageAltValue = {
  value: string
  alt: string
}

/**
 * An image a record carries, such as a product thumbnail or an avatar
 * ([[0202]]). The wire value is the URL. The resolver owns a signed URL, a
 * base URL and a CDN, and the field never learns a storage key.
 */
export type ImageField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'image'> & {
      kind: 'image'
      /** The alternative text, fixed for every record. */
      alt?: string
    }
>
