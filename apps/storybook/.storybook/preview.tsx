import { withThemeByClassName } from '@storybook/addon-themes'
import type { Preview } from '@storybook/react-vite'
import { BacklitProvider } from '@usebacklit/ui'
import { createMemoryRouter } from '@usebacklit/ui/memory-router'

import '../src/styles.css'

// Storybook has no router of an app, so each story gets a router that keeps the location in memory.
// One router for all stories: a new router on each render gives a new `Link`, and React then mounts the story again.
const router = createMemoryRouter('/')

const preview: Preview = {
  decorators: [
    (Story) => (
      <BacklitProvider router={router} endpoint="/backlit">
        <Story />
      </BacklitProvider>
    ),
    // The design system draws the dark mode under the class `dark`.
    withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' }),
  ],
  parameters: {
    // Each axe violation is a failing story test, in the Storybook UI and in `pnpm a11y`.
    a11y: { test: 'error' },
  },
}

export default preview
