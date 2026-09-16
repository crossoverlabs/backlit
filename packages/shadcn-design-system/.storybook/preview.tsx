import * as React from 'react'
import type { Preview } from '@storybook/react-vite'

import { ThemeProvider } from '../src/components/theme_provider.tsx'
import { TooltipProvider } from '../src/components/ui/tooltip.tsx'

import '../src/index.css'
import '../src/themes/taupe.css'

/**
 * Sets the `data-theme` attribute that a theme file answers to. The default
 * theme has no attribute, so the attribute is removed for it.
 */
function ThemeAttribute({ theme }: { theme: string }) {
  React.useLayoutEffect(() => {
    const root = document.documentElement

    if (theme === 'default') {
      root.removeAttribute('data-theme')
      return
    }

    root.setAttribute('data-theme', theme)
  }, [theme])

  return null
}

const preview: Preview = {
  globalTypes: {
    mode: {
      description: 'Light or dark mode',
      toolbar: {
        title: 'Mode',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
        ],
        dynamicTitle: true,
      },
    },
    theme: {
      description: 'Design system theme',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: [
          { value: 'default', title: 'Default' },
          { value: 'taupe', title: 'Taupe Terminal' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    mode: 'light',
    theme: 'default',
  },
  decorators: [
    (Story, context) => (
      <ThemeProvider forcedTheme={context.globals.mode === 'dark' ? 'dark' : 'light'}>
        <ThemeAttribute theme={context.globals.theme === 'taupe' ? 'taupe' : 'default'} />
        <TooltipProvider>
          <div className="bg-background text-foreground">
            <Story />
          </div>
        </TooltipProvider>
      </ThemeProvider>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: 'todo',
    },
  },
}

export default preview
