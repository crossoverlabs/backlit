import { db } from './db/client.ts'
import { LeadService } from './services/lead_service.ts'
import { DealService } from './services/deal_service.ts'
import { ViewingService } from './services/viewing_service.ts'
import { TagsRepository } from './repositories/tags_repository.ts'
import { PropertyService } from './services/property_service.ts'
import { MatchingService } from './services/matching_service.ts'
import { TimelineService } from './services/timeline_service.ts'
import { AreasRepository } from './repositories/areas_repository.ts'
import { DealsRepository } from './repositories/deals_repository.ts'
import { LeadsRepository } from './repositories/leads_repository.ts'
import { TasksRepository } from './repositories/tasks_repository.ts'
import { DashboardService } from './services/dashboard_service.ts'
import { AgentsRepository } from './repositories/agents_repository.ts'
import { ContactsRepository } from './repositories/contacts_repository.ts'
import { ViewingsRepository } from './repositories/viewings_repository.ts'
import { ActivitiesRepository } from './repositories/activities_repository.ts'
import { PropertiesRepository } from './repositories/properties_repository.ts'
import { LostReasonsRepository } from './repositories/lost_reasons_repository.ts'
import { NotificationsRepository } from './repositories/notifications_repository.ts'
import type { Repositories } from './types.ts'

/**
 * The one place that builds repositories and services on the database
 * handle. A Backlit resolver imports from here and never touches Drizzle.
 */
export const repositories: Repositories = {
  agents: new AgentsRepository(db),
  areas: new AreasRepository(db),
  tags: new TagsRepository(db),
  lostReasons: new LostReasonsRepository(db),
  contacts: new ContactsRepository(db),
  leads: new LeadsRepository(db),
  properties: new PropertiesRepository(db),
  deals: new DealsRepository(db),
  viewings: new ViewingsRepository(db),
  activities: new ActivitiesRepository(db),
  tasks: new TasksRepository(db),
  notifications: new NotificationsRepository(db),
}

export const services = {
  leads: new LeadService(db, repositories),
  deals: new DealService(db, repositories),
  viewings: new ViewingService(db, repositories),
  properties: new PropertyService(db, repositories),
  matching: new MatchingService(repositories),
  timeline: new TimelineService(repositories),
  dashboard: new DashboardService(repositories),
}

export { db }
