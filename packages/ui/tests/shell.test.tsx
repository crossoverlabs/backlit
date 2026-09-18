/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Manifest } from '@backlit/contract'
import { describe, expect, test, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'

import { renderApp } from './harness.tsx'
import { BacklitShell } from '../src/elements/shell.tsx'
import type { BacklitClientContract } from '../src/types.ts'

const manifest: Manifest = {
  preferences: { title: 'Backlit Commerce', logo: '/logo.svg' },
  areas: {
    main: {
      label: 'Main',
      resources: ['orders'],
      navigation: [{ label: 'Orders', resource: 'orders', view: 'list' }],
    },
    settings: {
      label: 'Settings',
      resources: ['preferences'],
      navigation: [{ label: 'Preferences', resource: 'preferences', view: 'list' }],
    },
  },
  extensions: [],
}

function clientFor(payload: Manifest | Promise<Manifest>): BacklitClientContract {
  return {
    getManifest: vi.fn().mockReturnValue(Promise.resolve(payload)),
    getView: vi.fn().mockResolvedValue(null),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
}

describe('BacklitShell', () => {
  test('draws the brand from the app preferences', async () => {
    const { container } = renderApp({
      root: () => (
        <BacklitShell resource="orders" view="list">
          content
        </BacklitShell>
      ),
      client: clientFor(manifest),
    })

    await waitFor(() => expect(screen.getByText('Backlit Commerce')).toBeInTheDocument())

    // The title names the app beside it, so the logo is decorative and carries
    // an empty alt — which is why it has no accessible name to query it by.
    expect(container.querySelector('img')).toHaveAttribute('src', '/logo.svg')
  })

  test('names the logo when the app authored no title', async () => {
    renderApp({
      root: () => (
        <BacklitShell resource="orders" view="list">
          content
        </BacklitShell>
      ),
      client: clientFor({ ...manifest, preferences: { logo: '/logo.svg' } }),
    })

    await waitFor(() => expect(screen.getByRole('img')).toBeInTheDocument())
    expect(screen.getByRole('img')).toHaveAccessibleName('App logo')
  })

  test('draws a wordmark alone, with the title as its name', async () => {
    renderApp({
      root: () => (
        <BacklitShell resource="orders" view="list">
          content
        </BacklitShell>
      ),
      client: clientFor({
        ...manifest,
        preferences: { title: 'Backlit Commerce', logo: '/wordmark.svg', logoVariant: 'wordmark' },
      }),
    })

    // The image carries the name, so the name is not drawn a second time
    // beside it and stands as the text of the image.
    await waitFor(() => expect(screen.getByRole('img')).toBeInTheDocument())
    expect(screen.getByRole('img')).toHaveAccessibleName('Backlit Commerce')
    expect(screen.queryByText('Backlit Commerce')).not.toBeInTheDocument()
  })

  test('draws the logo at the height the app declared', async () => {
    renderApp({
      root: () => (
        <BacklitShell resource="orders" view="list">
          content
        </BacklitShell>
      ),
      client: clientFor({
        ...manifest,
        preferences: { logo: '/wordmark.svg', logoVariant: 'wordmark', logoHeight: 44 },
      }),
    })

    await waitFor(() => expect(screen.getByRole('img')).toBeInTheDocument())
    expect(screen.getByRole('img')).toHaveStyle({ height: '44px' })
  })

  test("shows the addressed resource's area, not the primary one", async () => {
    renderApp({
      root: () => (
        <BacklitShell resource="preferences" view="list">
          content
        </BacklitShell>
      ),
      client: clientFor(manifest),
    })

    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Preferences' })).toBeInTheDocument()
    )
    expect(screen.queryByRole('link', { name: 'Orders' })).not.toBeInTheDocument()
  })

  test('falls back to the primary area when the address names no resource', async () => {
    renderApp({
      root: () => <BacklitShell>content</BacklitShell>,
      client: clientFor(manifest),
    })

    await waitFor(() => expect(screen.getByRole('link', { name: 'Orders' })).toBeInTheDocument())
  })

  test('renders its content while the manifest is still in flight', async () => {
    const { container } = renderApp({
      root: () => <BacklitShell>content</BacklitShell>,
      client: clientFor(new Promise<Manifest>(() => {})),
    })

    // The manifest never resolves, so this test passing is the point: the frame
    // and the content do not wait on it, and only the sidebar shows a pending
    // state.
    await waitFor(() => expect(screen.getByText('content')).toBeInTheDocument())
    expect(container.querySelector('[data-slot="sidebar-menu-skeleton"]')).toBeTruthy()
  })

  test('draws no brand row for an app that authored none', async () => {
    renderApp({
      root: () => (
        <BacklitShell resource="orders" view="list">
          content
        </BacklitShell>
      ),
      client: clientFor({ ...manifest, preferences: {} }),
    })

    await waitFor(() => expect(screen.getByRole('link', { name: 'Orders' })).toBeInTheDocument())
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByText('Backlit Commerce')).not.toBeInTheDocument()
  })
})
