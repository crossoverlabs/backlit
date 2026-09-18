import type { Database } from '../db/client.ts'
import { settings } from '../db/schema/main.ts'

export type SettingsValues = {
  newsletterName: string
  fromName: string
  fromEmail: string
  replyToEmail: string | null
  postalAddress: string | null
  teamEmails: string[]
  confirmationSubject: string | null
  confirmationBody: string | null
}

export class SettingsRepository {
  #db: Database

  /** The name that an email shows until the editor saves a newsletter name. */
  #fallbackNewsletterName: string

  constructor(db: Database, options: { fallbackNewsletterName: string }) {
    this.#db = db
    this.#fallbackNewsletterName = options.fallbackNewsletterName
  }

  /** Returns null until the editor saves a settings page the first time. */
  async get() {
    const [row] = await this.#db.select().from(settings)
    return row ?? null
  }

  /**
   * Returns the settings values that each email shows around its body. An email
   * can go out before the editor saves them, thus each value has a fallback.
   */
  async emailValues() {
    const saved = await this.get()
    return {
      newsletterName: saved?.newsletterName ?? this.#fallbackNewsletterName,
      postalAddress: saved?.postalAddress ?? '',
    }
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
