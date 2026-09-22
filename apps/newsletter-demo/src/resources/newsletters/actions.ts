import type { z } from 'zod'

import { newsletters } from './resource.ts'
import { draftEdit, newsletterList } from './views.ts'
import { repositories, services } from '../../container.ts'
import { E_EMAIL_NOT_SENT, E_SENDER_NOT_CONFIGURED } from '../../errors.ts'
import { confirmSendSchema, draftSchema, sendTestSchema, uuidSchema } from '../../schemas.ts'

/** The draft columns of a save. It does not include the values for the preview. */
function draftContent(data: z.output<typeof draftSchema>) {
  return {
    subject: data.subject,
    previewText: data.previewText,
    bodyMarkdown: data.bodyMarkdown,
  }
}

export const createDraft = newsletters.action('create', draftSchema).use(async (ctx) => {
  const draft = await services.newsletters.createDraft(draftContent(ctx.data))
  return ctx.redirectTo(draftEdit, [draft.id]).notify({ text: 'Draft saved.', tone: 'success' })
})

export const updateDraft = newsletters.action('update', ['id'], draftSchema).use(async (ctx) => {
  if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
    return ctx.fail('This draft does not exist.')
  }
  const draft = await services.newsletters.updateDraft(ctx.paramValues.id, draftContent(ctx.data))
  if (!draft) return ctx.fail('This draft no longer exists.')
  return ctx.redirectTo(draftEdit, [draft.id]).notify({ text: 'Draft saved.', tone: 'success' })
})

export const sendTest = newsletters.action('send_test', ['id'], sendTestSchema).use(async (ctx) => {
  if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
    return ctx.fail('This draft does not exist.')
  }
  const draft = await repositories.newsletters.find(ctx.paramValues.id)
  if (!draft || draft.status !== 'draft') return ctx.fail('This draft no longer exists.')
  if (!draft.subject.trim() || !draft.bodyMarkdown.trim()) {
    return ctx.fail('Save a subject and a body before you send a test.')
  }

  try {
    await services.mailer.sendTest({ email: ctx.data.email, draft })
  } catch (error) {
    if (error instanceof E_SENDER_NOT_CONFIGURED) {
      return ctx.fail('Save the Sender settings before you send email.')
    }
    if (error instanceof E_EMAIL_NOT_SENT) {
      console.error(error)
      return ctx.fail('Resend did not accept the email.')
    }
    throw error
  }

  return ctx.notify({ text: `Test email sent to ${ctx.data.email}.`, tone: 'success' })
})

/** Tells the editor which values a send needs, as one sentence. */
export function missingMessage(missing: string[]) {
  const values = new Intl.ListFormat('en', { type: 'conjunction' }).format(missing)
  return `Before a send, save ${values}.`
}

export const sendNewsletter = newsletters
  .action('send', ['id'], confirmSendSchema)
  .use(async (ctx) => {
    if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
      return ctx.fail('This draft does not exist.')
    }

    const result = await services.sends.confirm(ctx.paramValues.id)
    if (result.kind === 'not_draft') return ctx.fail('This draft no longer exists.')
    if (result.kind === 'no_recipients') return ctx.fail('There are no active subscribers.')
    if (result.kind === 'incomplete') {
      return ctx.fail(missingMessage(result.missing))
    }

    return ctx.redirectTo(newsletterList).notify({
      text: `The send to ${result.recipientCount} subscribers started.`,
      tone: 'success',
    })
  })
