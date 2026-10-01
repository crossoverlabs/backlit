import { defineApp } from '@backlit/sdk'
import { emailPasswordAuth } from '@backlit/email-password-auth'

import { APP_NAME } from './config.ts'
import { userProvider } from './user_provider.ts'

export const app = defineApp({
  preferences: {
    title: APP_NAME,
    logo: '/raven.svg',
    logoDark: '/raven-dark.svg',
    logoVariant: 'wordmark',
    logoHeight: 22,
  },
  // The editors log in with an email and a password. The extension serves the
  // login page at auth/login.
  extensions: [
    emailPasswordAuth({
      users: userProvider,
      redirect: { resource: 'dashboard', view: 'overview' },
    }),
  ],
  areas: {
    main: {
      label: 'Newsletter',
      icon: 'envelope-simple',
      resources: {
        dashboard: () => import('./resources/dashboard/main.ts'),
        newsletters: () => import('./resources/newsletters/main.ts'),
        subscribers: () => import('./resources/subscribers/main.ts'),
        newsletter_settings: () => import('./resources/newsletter_settings/main.ts'),
        sender_settings: () => import('./resources/sender_settings/main.ts'),
        team_settings: () => import('./resources/team_settings/main.ts'),
        confirmation_settings: () => import('./resources/confirmation_settings/main.ts'),
      },
      navigation: [
        { label: 'Dashboard', resource: 'dashboard', view: 'overview', icon: 'chart-line' },
        { label: 'Newsletters', resource: 'newsletters', view: 'list', icon: 'envelope-simple' },
        { label: 'Subscribers', resource: 'subscribers', view: 'list', icon: 'users' },
        // One page for each kind of setting. The pages save to the one settings
        // row. The app has few pages, so the settings are a group of this area
        // and not an area of their own.
        {
          label: 'Settings',
          items: [
            {
              label: 'Newsletter',
              resource: 'newsletter_settings',
              view: 'edit',
              icon: 'newspaper',
            },
            { label: 'Sender', resource: 'sender_settings', view: 'edit', icon: 'paper-plane' },
            {
              label: 'Team addresses',
              resource: 'team_settings',
              view: 'edit',
              icon: 'users-three',
            },
            {
              label: 'Confirmation email',
              resource: 'confirmation_settings',
              view: 'edit',
              icon: 'envelope-open',
            },
          ],
        },
      ],
    },
  },
})
