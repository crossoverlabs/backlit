/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { Banner, BannerTitle } from '@backlit/shadcn-design-system'

import { useBanner } from '../hooks.ts'

/**
 * Draws the banner store's current entries at the top of the shell ([[0108]]):
 * one strip per condition, nothing when there is none. The wording is each
 * entry's own — the sources decide what a condition says, this only draws it.
 *
 * A `danger` tone draws with the error variant; the contract's tone names the
 * meaning and the design system's variant names the paint.
 */
export function BacklitBanner(): React.ReactElement | null {
  const entries = useBanner()

  if (entries.length === 0) {
    return null
  }

  return (
    <>
      {entries.map((entry) => (
        <Banner key={entry.key} variant={entry.tone === 'danger' ? 'destructive' : 'warning'}>
          <BannerTitle>{entry.text}</BannerTitle>
        </Banner>
      ))}
    </>
  )
}
