import { withThemeByClassName } from '@storybook/addon-themes'
import type { Preview } from '@storybook/react-vite'
import { BacklitProvider } from '@usebacklit/ui'

import '../src/styles.css'

const preview: Preview = {
  decorators: [
    (Story) => (
      <BacklitProvider>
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
