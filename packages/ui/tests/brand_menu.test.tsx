/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Manifest } from '@backlit/contract'
import { fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { ThemeProvider, SidebarProvider, type IconRegistry } from '@backlit/shadcn-design-system'
import { BacklitSidebar } from '../src/elements/sidebar/sidebar.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { renderApp } from './harness.tsx'

const twoAreas: Manifest = {
  preferences: { title: 'Acme' },
  areas: {
    main: {
      label: 'Main',
      resources: ['users'],
      navigation: [{ label: 'Users', resource: 'users', view: 'list' }],
    },
    settings: {
      label: 'Settings',
      resources: ['profile'],
      navigation: [{ label: 'Profile', resource: 'profile', view: 'edit' }],
    },
    // An area with no navigation has no address ([[0185]]).
    hidden: { label: 'Hidden', resources: ['audit'], navigation: [] },
  },
  extensions: [],
}

const oneArea: Manifest = {
  preferences: { title: 'Acme' },
  areas: {
    main: {
      label: 'Main',
      resources: ['users'],
      navigation: [{ label: 'Users', resource: 'users', view: 'list' }],
    },
  },
  extensions: [],
}

/** Mounts the sidebar in the provider stack of `BacklitApp`, which owns the colour mode. */
function renderSidebar(manifest: Manifest, area: string, icons?: IconRegistry) {
  const client: BacklitClientContract = {
    getManifest: vi.fn().mockResolvedValue(manifest),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }

  return renderApp({
    root: () => (
      <ThemeProvider>
        <SidebarProvider>
          <BacklitSidebar area={area} />
        </SidebarProvider>
      </ThemeProvider>
    ),
    path: '/',
    client,
    ...(icons && { icons }),
  })
}

// The provider writes the mode on `<html>`, which outlives one test.
afterEach(() => {
  document.documentElement.classList.remove('light', 'dark')
})

describe('Brand menu', () => {
  test('lists each other area that has an address, as a link to it', async () => {
    renderSidebar(twoAreas, 'main')

    fireEvent.click(await screen.findByRole('button', { name: 'Acme' }))

    const items = await screen.findAllByRole('menuitem')
    expect(items.map((item) => [item.textContent, item.getAttribute('href')])).toEqual([
      ['Settings', '/profile/edit'],
    ])
  })

  test('has no group of areas for an app with one area', async () => {
    renderSidebar(oneArea, 'main')

    fireEvent.click(await screen.findByRole('button', { name: 'Acme' }))

    expect(await screen.findByText('Theme')).toBeInTheDocument()
    expect(screen.queryAllByRole('menuitem')).toEqual([])
    expect(screen.queryByRole('separator')).not.toBeInTheDocument()
  })

  test('draws the icon of an area from the registry of the application', async () => {
    const manifest: Manifest = {
      ...twoAreas,
      areas: {
        ...twoAreas.areas,
        settings: {
          label: 'Settings',
          icon: 'gear',
          resources: ['profile'],
          navigation: [{ label: 'Profile', resource: 'profile', view: 'edit' }],
        },
      },
    }
    renderSidebar(manifest, 'main', { gear: () => <svg data-testid="gear-icon" /> })

    fireEvent.click(await screen.findByRole('button', { name: 'Acme' }))

    const item = await screen.findByRole('menuitem', { name: 'Settings' })
    expect(item).toContainElement(screen.getByTestId('gear-icon'))
  })

  test('sets the colour mode from the Theme row', async () => {
    renderSidebar(oneArea, 'main')

    fireEvent.click(await screen.findByRole('button', { name: 'Acme' }))
    const modes = await screen.findAllByRole('menuitemradio')
    expect(
      modes.map((mode) => [mode.getAttribute('aria-label'), mode.getAttribute('aria-checked')])
    ).toEqual([
      ['Light', 'false'],
      ['Dark', 'false'],
      ['System', 'true'],
    ])

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Dark' }))

    expect(document.documentElement).toHaveClass('dark')
  })
})

describe('Brand logo', () => {
  test('draws the logo one time when the app gave no dark file', async () => {
    renderSidebar({ ...oneArea, preferences: { logo: '/logo.svg' } }, 'main')

    const images = await screen.findAllByRole('img', { name: 'App logo' })
    expect(images.map((image) => [image.getAttribute('src'), image.className])).toEqual([
      ['/logo.svg', 'shrink-0 rounded-lg object-contain'],
    ])
  })

  test('draws one image for each colour mode when the app gave a dark file', async () => {
    renderSidebar(
      { ...oneArea, preferences: { logo: '/logo.svg', logoDark: '/logo-dark.svg' } },
      'main'
    )

    const images = await screen.findAllByRole('img', { name: 'App logo' })
    expect(images.map((image) => [image.getAttribute('src'), image.className])).toEqual([
      ['/logo.svg', 'shrink-0 rounded-lg object-contain dark:hidden'],
      ['/logo-dark.svg', 'shrink-0 rounded-lg object-contain not-dark:hidden'],
    ])
  })
})

describe('Area back row', () => {
  test('links an area that is not the main area to the address of the main area', async () => {
    renderSidebar(twoAreas, 'settings')

    const back = await screen.findByRole('link', { name: 'Back to Main' })
    expect(back).toHaveAttribute('href', '/users/list')
  })

  test('takes the place of the brand row', async () => {
    renderSidebar(twoAreas, 'settings')

    expect(await screen.findByRole('link', { name: 'Back to Main' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Acme' })).not.toBeInTheDocument()
  })

  test('is absent in the main area, which keeps the brand row', async () => {
    renderSidebar(twoAreas, 'main')

    expect(await screen.findByRole('button', { name: 'Acme' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /back to/i })).not.toBeInTheDocument()
  })

  test('is absent when the main area has no address, and the brand row stays', async () => {
    const manifest: Manifest = {
      ...twoAreas,
      areas: {
        main: { label: 'Main', resources: ['users'], navigation: [] },
        settings: {
          label: 'Settings',
          resources: ['profile'],
          navigation: [{ label: 'Profile', resource: 'profile', view: 'edit' }],
        },
      },
    }
    renderSidebar(manifest, 'settings')

    expect(await screen.findByRole('button', { name: 'Acme' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /back to/i })).not.toBeInTheDocument()
  })
})
