/*
 * @backlit/design-system
 *
 * (c) Backlit
 *
 * The cn helper from coss ui (https://coss.com/ui/docs). Merges conditional
 * class lists and resolves conflicting Tailwind utilities to the last one wins.
 */

import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
