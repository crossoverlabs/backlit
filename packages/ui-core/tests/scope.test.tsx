import { expect, test } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import { useCurrentZone, useRequestState, ViewScope, ZoneScope } from '../src/main.ts'

test('useRequestState returns "ready" outside any scope', async () => {
  const { result } = await renderHook(() => useRequestState())

  expect(result.current).toBe('ready')
})

test('ViewScope exposes its request state to descendants', async () => {
  const { result } = await renderHook(() => useRequestState(), {
    wrapper: ({ children }) => <ViewScope state="refreshing">{children}</ViewScope>,
  })

  expect(result.current).toBe('refreshing')
})

test('ZoneScope propagates refreshing from a parent view or zone', async () => {
  const { result } = await renderHook(() => useRequestState(), {
    wrapper: ({ children }) => (
      <ViewScope state="refreshing">
        <ZoneScope id="outer" address={{ resource: 'invoices', zone: 'outer' }} state="ready">
          <ZoneScope id="inner" address={{ resource: 'invoices', zone: 'inner' }} state="error">
            {children}
          </ZoneScope>
        </ZoneScope>
      </ViewScope>
    ),
  })

  expect(result.current).toBe('refreshing')
})

test('ZoneScope does not propagate error from a parent view or zone to healthy children', async () => {
  const { result } = await renderHook(() => useRequestState(), {
    wrapper: ({ children }) => (
      <ViewScope state="error">
        <ZoneScope id="outer" address={{ resource: 'invoices', zone: 'outer' }} state="error">
          <ZoneScope id="inner" address={{ resource: 'invoices', zone: 'inner' }} state="ready">
            {children}
          </ZoneScope>
        </ZoneScope>
      </ViewScope>
    ),
  })

  expect(result.current).toBe('ready')
})

test('useCurrentZone returns null outside any scope', async () => {
  const { result } = await renderHook(() => useCurrentZone())

  expect(result.current).toBeNull()
})

test('useCurrentZone returns null inside ViewScope', async () => {
  const { result } = await renderHook(() => useCurrentZone(), {
    wrapper: ({ children }) => <ViewScope state="ready">{children}</ViewScope>,
  })

  expect(result.current).toBeNull()
})

test('useCurrentZone returns the id and address of the enclosing ZoneScope', async () => {
  const address = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const { result } = await renderHook(() => useCurrentZone(), {
    wrapper: ({ children }) => (
      <ZoneScope id="zone-instance-1" address={address}>
        {children}
      </ZoneScope>
    ),
  })

  expect(result.current).toEqual({ id: 'zone-instance-1', address })
})

test('useCurrentZone returns the nearest enclosing ZoneScope when zones are nested', async () => {
  const outerAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const innerAddress = { resource: 'invoices', zone: 'activity', args: ['42'] }
  const { result } = await renderHook(() => useCurrentZone(), {
    wrapper: ({ children }) => (
      <ZoneScope id="outer-id" address={outerAddress}>
        <ZoneScope id="inner-id" address={innerAddress}>
          {children}
        </ZoneScope>
      </ZoneScope>
    ),
  })

  expect(result.current).toEqual({ id: 'inner-id', address: innerAddress })
})

test('ViewScope resets useCurrentZone to null inside an enclosing ZoneScope', async () => {
  const outerAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const { result } = await renderHook(() => useCurrentZone(), {
    wrapper: ({ children }) => (
      <ZoneScope id="outer-id" address={outerAddress}>
        <ViewScope state="ready">{children}</ViewScope>
      </ZoneScope>
    ),
  })

  expect(result.current).toBeNull()
})
