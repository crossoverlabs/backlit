import { eq, sql } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import { users } from '../db/schema/main.ts'

/** An editor without the password hash. This is what the app keeps on a request. */
export type Editor = {
  id: string
  email: string
  name: string
  tokenVersion: number
}

/** The columns of an editor, without the password hash. */
const editorColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  tokenVersion: users.tokenVersion,
}

export class UsersRepository {
  #db: Database

  constructor(db: Database) {
    this.#db = db
  }

  /** Returns the editor with this email, or null. The email ignores case. */
  async findByEmail(email: string): Promise<Editor | null> {
    const [row] = await this.#db.select(editorColumns).from(users).where(eq(users.email, email))
    return row ?? null
  }

  /** Returns the editor with this id, or null. */
  async findById(id: string): Promise<Editor | null> {
    const [row] = await this.#db.select(editorColumns).from(users).where(eq(users.id, id))
    return row ?? null
  }

  /** Returns the password hash of the editor, or null when the editor does not exist. */
  async passwordHashOf(id: string): Promise<string | null> {
    const [row] = await this.#db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, id))
    return row?.passwordHash ?? null
  }

  /**
   * Creates an editor, or replaces the name and the password of the editor
   * with this email. A replaced password increases the token version, so the
   * old sessions of the editor end.
   */
  async upsert(values: { email: string; name: string; passwordHash: string }): Promise<Editor> {
    const [row] = await this.#db
      .insert(users)
      .values(values)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          name: values.name,
          passwordHash: values.passwordHash,
          tokenVersion: sql`${users.tokenVersion} + 1`,
        },
      })
      .returning(editorColumns)
    return row!
  }
}
