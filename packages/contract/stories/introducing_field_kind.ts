/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { Field, FieldBase, GetFieldRoleOptionsFor } from '@backlit/contract'

export interface AvatarDisplayVariants {
  circle: 'circle'
  square: 'square'
}

export type AvatarDisplayVariant = AvatarDisplayVariants[keyof AvatarDisplayVariants]

export type AvatarField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'avatar'> & {
      kind: 'avatar'
      url: string
    }
>

declare module '@backlit/contract' {
  interface DisplayRoleVariants {
    avatar: AvatarDisplayVariant
  }

  interface Fields {
    avatar: AvatarField
  }
}

export const avatar = {
  kind: 'avatar',
  name: 'avatar',
  label: 'Avatar',
  url: '/avatars/1.png',
  displayVariant: 'circle',
} satisfies Field
