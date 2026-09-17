import { leadSource } from '../enums/main.ts'
import type { Repositories, DashboardSummary } from '../types.ts'

const day = 24 * 60 * 60 * 1000

/** The numbers on the dashboard, for the agency or for one agent. */
export class DashboardService {
  #repositories: Repositories

  constructor(repositories: Repositories) {
    this.#repositories = repositories
  }

  async summary(agentId?: string): Promise<DashboardSummary> {
    const now = new Date()
    const startOfToday = new Date(now)
    startOfToday.setHours(0, 0, 0, 0)
    const startOfTomorrow = new Date(startOfToday.getTime() + day)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const { leads, deals, tasks, viewings, properties } = this.#repositories
    const byStatus = await properties.countByStatus()
    const newLeads = await leads.countByStatus(new Date(now.getTime() - 7 * day))
    const sources = await leads.countBySource(new Date(now.getTime() - 30 * day))

    return {
      activeListings: byStatus.get('active') ?? 0,
      underOffer: byStatus.get('under_offer') ?? 0,
      newLeadsLast7Days: [...newLeads.values()].reduce((sum, count) => sum + count, 0),
      viewingsToday: await viewings.countScheduled(startOfToday, startOfTomorrow, agentId),
      overdueTasks: await tasks.countOverdue(agentId),
      pipeline: await deals.pipeline(agentId),
      wonThisMonth: await deals.wonSince(startOfMonth, agentId),
      leadSourcesLast30Days: leadSource.values
        .map((source) => ({ source, count: sources.get(source) ?? 0 }))
        .sort((a, b) => b.count - a.count),
    }
  }
}
