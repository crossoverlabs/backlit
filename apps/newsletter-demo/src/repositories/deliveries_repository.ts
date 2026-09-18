import { count, eq } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import { deliveries } from '../db/schema/main.ts'
import { deliveryStatus } from '../enums/main.ts'

export class DeliveriesRepository {
  #db: Database

  constructor(db: Database) {
    this.#db = db
  }

  /**
   * How many deliveries of one newsletter each status has, plus `all`. The
   * send progress reads it. A status with no delivery has the count 0.
   */
  async countsByStatus(newsletterId: string) {
    const rows = await this.#db
      .select({ status: deliveries.status, total: count() })
      .from(deliveries)
      .where(eq(deliveries.newsletterId, newsletterId))
      .groupBy(deliveries.status)

    const counts = Object.fromEntries(
      ['all', ...deliveryStatus.values].map((status) => [status, 0])
    ) as Record<(typeof deliveryStatus.values)[number] | 'all', number>
    for (const row of rows) {
      counts[row.status] = row.total
      counts.all += row.total
    }

    return counts
  }
}
