/*
 * @backlit/design-system
 *
 * (c) Backlit
 *
 * Separator from coss ui (https://coss.com/ui/docs/components/separator).
 * Copied per coss ui's copy-paste model; import paths adapted to this repo.
 */

import { Separator as SeparatorPrimitive } from '@base-ui/react/separator'
import type React from 'react'
import { cn } from '../../lib/utils.ts'

export function Separator({
  className,
  orientation = 'horizontal',
  ...props
}: SeparatorPrimitive.Props): React.ReactElement {
  return (
    <SeparatorPrimitive
      className={cn(
        "shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:not-[[class^='h-']]:not-[[class*='_h-']]:self-stretch",
        className
      )}
      data-slot="separator"
      orientation={orientation}
      {...props}
    />
  )
}

export { SeparatorPrimitive }
