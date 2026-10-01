import type { UserProvider } from '@backlit/email-password-auth/types'

import { repositories, services } from './container.ts'
import type { Editor } from './repositories/users_repository.ts'

declare module '@backlit/sdk/types' {
  /** The signed-in editor on `ctx.user`. It has no password hash. */
  interface AuthUser extends Editor {}
}

/**
 * Gives the email and password extension the editors of the app. The users
 * table and the password hashing stay in the app.
 */
export const userProvider: UserProvider = {
  findByEmail: (email) => repositories.users.findByEmail(email),
  findById: (id) => repositories.users.findById(id),

  async verifyPassword(user, password) {
    const hash = await repositories.users.passwordHashOf(user.id)
    return hash !== null && services.passwords.verify(hash, password)
  },

  getId: (user) => user.id,
  getTokenVersion: (user) => String(user.tokenVersion),
}
