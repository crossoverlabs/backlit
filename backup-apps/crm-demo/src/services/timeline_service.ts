import { formatAmount } from './deal_service.ts'
import { activityKind, offerSide, viewingStatus } from '../enums/main.ts'
import type { Subject, Repositories, TimelineItem } from '../types.ts'

/** One feed for a record from its activities, viewings, offers, and tasks. */
export class TimelineService {
  #repositories: Repositories

  constructor(repositories: Repositories) {
    this.#repositories = repositories
  }

  /** The newest entries about a subject, newest first. */
  async forSubject(subject: Subject, limit = 50): Promise<TimelineItem[]> {
    const items: TimelineItem[] = []

    const activities = await this.#repositories.activities.list({
      where: { subject },
      sort: [],
      page: 1,
      perPage: limit,
    })
    for (const activity of activities.rows) {
      items.push({
        kind: 'activity',
        id: activity.id,
        at: activity.occurredAt,
        title: `${activityKind.label(activity.kind)}: ${activity.summary}`,
        body: activity.body ?? activity.outcome,
        agent: activity.agent,
        status: activity.kind,
      })
    }

    if (!('leadId' in subject)) {
      const viewings = await this.#repositories.viewings.list({
        where: subject,
        sort: [{ column: 'scheduledAt', direction: 'desc' }],
        page: 1,
        perPage: limit,
      })
      for (const viewing of viewings.rows) {
        items.push({
          kind: 'viewing',
          id: viewing.id,
          at: viewing.scheduledAt,
          title: `Viewing of ${viewing.property.reference} with ${viewing.contact.name}`,
          body: viewing.feedback ?? viewing.cancelReason,
          agent: viewing.agent,
          status: viewingStatus.label(viewing.status),
        })
      }
    }

    if ('dealId' in subject) {
      for (const offer of await this.#repositories.deals.offersFor(subject.dealId)) {
        items.push({
          kind: 'offer',
          id: offer.id,
          at: offer.submittedAt,
          title: `${offerSide.label(offer.side)} offer of ${formatAmount(offer.amount)}`,
          body: offer.conditions,
          agent: null,
          status: offer.status,
        })
      }
    }

    const tasks = await this.#repositories.tasks.list({
      where: { subject },
      sort: [{ column: 'dueAt', direction: 'desc' }],
      page: 1,
      perPage: limit,
    })
    for (const task of tasks.rows) {
      items.push({
        kind: 'task',
        id: task.id,
        at: task.completedAt ?? task.dueAt,
        title: task.title,
        body: task.description,
        agent: task.assignee,
        status: task.status,
      })
    }

    return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit)
  }
}
