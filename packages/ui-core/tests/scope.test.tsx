import { expect, test } from 'vitest'
import { render } from 'vitest-browser-react'

import { ViewScope, ZoneScope } from '../src/main.ts'
import { ScopeStateProbe } from './helpers/zones.tsx'

test('useRequestState returns "ready" outside any scope', async () => {
  const screen = await render(<ScopeStateProbe label="root" />)
  await expect.element(screen.getByRole('status')).toHaveTextContent('ready')
})

test('ViewScope exposes its request state to descendants', async () => {
  const screen = await render(
    <ViewScope state="refreshing">
      <ScopeStateProbe label="view" />
    </ViewScope>
  )
  await expect.element(screen.getByRole('status')).toHaveTextContent('refreshing')
})

test('ZoneScope propagates refreshing from a parent view or zone', async () => {
  const screen = await render(
    <ViewScope state="refreshing">
      <ZoneScope id="outer" state="ready">
        <ZoneScope id="inner" state="error">
          <ScopeStateProbe label="inner" />
        </ZoneScope>
      </ZoneScope>
    </ViewScope>
  )
  await expect.element(screen.getByRole('status')).toHaveTextContent('refreshing')
})

test('ZoneScope does not propagate error from a parent view or zone to healthy children', async () => {
  const screen = await render(
    <ViewScope state="error">
      <ZoneScope id="outer" state="error">
        <ZoneScope id="inner" state="ready">
          <ScopeStateProbe label="inner" />
        </ZoneScope>
      </ZoneScope>
    </ViewScope>
  )
  await expect.element(screen.getByRole('status')).toHaveTextContent('ready')
})
