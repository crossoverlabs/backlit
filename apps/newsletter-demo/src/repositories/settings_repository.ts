import type { Database } from '../db/client.ts'
import { settings } from '../db/schema/main.ts'

export type SettingsValues = {
  newsletterName: string
  fromName: string
  fromEmail: string
  replyToEmail: string | null
  postalAddress: string | null
  teamEmails: string[]
}

export class SettingsRepository {
  #db: Database

  constructor(db: Database) {
    this.#db = db
  }

  /** Returns null until the editor saves a settings page the first time. */
  async get() {
    const [row] = await this.#db.select().from(settings)
    return row ?? null
  }

  /**
   * Saves the columns of one settings page. The first save creates the row, and
   * each subsequent save changes only the columns it names.
   */
  async save(values: Partial<SettingsValues>) {
    const [row] = await this.#db
      .insert(settings)
      .values(values)
      .onConflictDoUpdate({ target: settings.id, set: { ...values, updatedAt: new Date() } })
      .returning()
    return row!
  }
}
