import type { AgentFixture } from '../../../types.ts'

/** The agency staff. The first one is the admin and the default current user. */
export const agentFixtures: readonly AgentFixture[] = [
  {
    name: 'Priya Sharma',
    email: 'priya@gurgaonhomes.in',
    phone: '+919810012345',
    role: 'admin',
  },
  {
    name: 'Rohit Malhotra',
    email: 'rohit@gurgaonhomes.in',
    phone: '+919811023456',
    role: 'agent',
  },
  {
    name: 'Neha Kapoor',
    email: 'neha@gurgaonhomes.in',
    phone: '+919812034567',
    role: 'agent',
  },
  {
    name: 'Arjun Mehta',
    email: 'arjun@gurgaonhomes.in',
    phone: '+919813045678',
    role: 'agent',
  },
  {
    name: 'Simran Kaur',
    email: 'simran@gurgaonhomes.in',
    phone: '+919814056789',
    role: 'agent',
  },
  {
    name: 'Vikram Rathore',
    email: 'vikram@gurgaonhomes.in',
    phone: '+919815067890',
    role: 'agent',
  },
  {
    name: 'Ananya Iyer',
    email: 'ananya@gurgaonhomes.in',
    phone: '+919816078901',
    role: 'agent',
  },
  {
    name: 'Karan Bajaj',
    email: 'karan@gurgaonhomes.in',
    phone: '+919817089012',
    role: 'agent',
  },
]
