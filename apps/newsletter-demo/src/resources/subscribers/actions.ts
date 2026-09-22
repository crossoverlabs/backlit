import { subscribers } from './resource.ts'
import { subscriberList } from './views.ts'
import { repositories, services } from '../../container.ts'
import { E_EMAIL_NOT_SENT, E_SENDER_NOT_CONFIGURED } from '../../errors.ts'
import {
  createSubscriberSchema,
  sendConfirmationSchema,
  updateSubscriberSchema,
  uuidSchema,
} from '../../schemas.ts'

export const createSubscriber = subscribers
  .action('create', createSubscriberSchema)
  .use(async (ctx) => {
    const subscriber = await repositories.subscribers.create({
      email: ctx.data.email,
      name: ctx.data.name || null,
      status: ctx.data.status,
    })
    if (!subscriber) {
      return ctx.fail('A subscriber with this email already exists.')
    }
    return ctx.redirectTo(subscriberList).notify({ text: 'Subscriber added.', tone: 'success' })
  })

export const updateSubscriber = subscribers
  .action('update', ['id'], updateSubscriberSchema)
  .use(async (ctx) => {
    if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
      return ctx.fail('This subscriber does not exist.')
    }

    const result = await repositories.subscribers.update(ctx.paramValues.id, {
      email: ctx.data.email,
      name: ctx.data.name || null,
      status: ctx.data.status,
    })

    if (result.kind === 'missing') {
      return ctx.fail('This subscriber no longer exists.')
    }
    if (result.kind === 'duplicate') {
      return ctx.fail('Another subscriber already uses this email.')
    }

    return ctx.redirectTo(subscriberList).notify({ text: 'Subscriber saved.', tone: 'success' })
  })

export const sendConfirmation = subscribers
  .action('send_confirmation', ['id'], sendConfirmationSchema)
  .use(async (ctx) => {
    if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
      return ctx.fail('This subscriber does not exist.')
    }

    try {
      const result = await services.subscriptions.sendConfirmation(ctx.paramValues.id)
      if (result.kind === 'not_pending') {
        return ctx.fail('This subscriber is not pending.')
      }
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

    return ctx.notify({ text: 'Confirmation email sent.', tone: 'success' })
  })
