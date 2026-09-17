import { defineApp } from '@backlit/sdk'

export const app = defineApp({
  preferences: { title: 'Raven', logo: '/raven.svg', logoVariant: 'wordmark', logoHeight: 20 },
  areas: {
    main: {
      resources: {
        newsletters: () => import('./resources/newsletters.ts'),
        subscribers: () => import('./resources/subscribers.ts'),
      },
      navigation: [
        { label: 'Newsletters', resource: 'newsletters', view: 'list', icon: 'envelope-simple' },
        { label: 'Subscribers', resource: 'subscribers', view: 'list', icon: 'users' },
      ],
    },
  },
})
