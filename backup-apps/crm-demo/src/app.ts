import { defineApp } from '@backlit/sdk'

/**
 * The CRM for a Gurgaon real estate agency. Every request passes the
 * authenticate middleware, so each resolver sees the signed-in agent.
 */
export const app = defineApp({
  preferences: {
    title: 'Gurgaon Homes',
  },
  middleware: [() => import('./middleware/authenticate.ts')],
  areas: {
    main: {
      resources: {
        dashboard: () => import('./resources/dashboard.ts'),
        leads: () => import('./resources/leads.ts'),
        deals: () => import('./resources/deals.ts'),
        viewings: () => import('./resources/viewings.ts'),
        tasks: () => import('./resources/tasks.ts'),
        notifications: () => import('./resources/notifications.ts'),
        timelines: () => import('./resources/timelines.ts'),
        contacts: () => import('./resources/contacts.ts'),
        properties: () => import('./resources/properties.ts'),
        areas: () => import('./resources/areas.ts'),
        lostReasons: () => import('./resources/lost_reasons.ts'),
        agents: () => import('./resources/agents.ts'),
      },
      navigation: [
        { label: 'Dashboard', resource: 'dashboard', view: 'home', icon: 'insights' },
        { label: 'Leads', resource: 'leads', view: 'list', icon: 'customers' },
        { label: 'Deals', resource: 'deals', view: 'list', icon: 'workflows' },
        { label: 'Viewings', resource: 'viewings', view: 'list', icon: 'bookings' },
        { label: 'Tasks', resource: 'tasks', view: 'list', icon: 'availability' },
        { label: 'Notifications', resource: 'notifications', view: 'list', icon: 'activity' },
        { label: 'Timelines', resource: 'timelines', view: 'studies', icon: 'workflows' },
        { label: 'Agents', resource: 'agents', view: 'list', icon: 'teams' },
      ],
    },
  },
})
