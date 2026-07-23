/*
 * @backlit/design-system
 *
 * (c) Backlit
 *
 * Spinner from coss ui (https://coss.com/ui/docs/components/spinner).
 * Copied per coss ui's copy-paste model; import paths adapted to this repo.
 */

import { Loader2Icon } from 'lucide-react'
import type React from 'react'
import { cn } from '../../lib/utils.ts'

export function Spinner({
  className,
  ...props
}: React.ComponentProps<typeof Loader2Icon>): React.ReactElement {
  return (
    <Loader2Icon
      aria-label="Loading"
      className={cn('animate-spin', className)}
      role="status"
      {...props}
    />
  )
}
