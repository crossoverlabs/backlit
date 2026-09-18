import { defineApp } from '@backlit/sdk'

export const app = defineApp({
  preferences: {
    title: 'Raven',
    logo: '/raven.svg',
    logoDark: '/raven-dark.svg',
    logoVariant: 'wordmark',
    logoHeight: 20,
  },
  areas: {
    main: {
      label: 'Newsletter',
      icon: 'envelope-simple',
      resources: {
        newsletters: () => import('./resources/newsletters.ts'),
        subscribers: () => import('./resources/subscribers.ts'),
      },
      navigation: [
        { label: 'Newsletters', resource: 'newsletters', view: 'list', icon: 'envelope-simple' },
        { label: 'Subscribers', resource: 'subscribers', view: 'list', icon: 'users' },
      ],
    },
    // One page for each kind of setting. The pages save to the one settings row.
    settings: {
      label: 'Settings',
      icon: 'gear',
      resources: {
        newsletter_settings: () => import('./resources/newsletter_settings.ts'),
        sender_settings: () => import('./resources/sender_settings.ts'),
        team_settings: () => import('./resources/team_settings.ts'),
      },
      navigation: [
        { label: 'Newsletter', resource: 'newsletter_settings', view: 'edit', icon: 'newspaper' },
        { label: 'Sender', resource: 'sender_settings', view: 'edit', icon: 'paper-plane' },
        { label: 'Team addresses', resource: 'team_settings', view: 'edit', icon: 'users-three' },
      ],
    },
  },
})
