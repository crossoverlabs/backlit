import { Hono, type Context } from 'hono'

import { subscribeSchema } from './schemas/main.ts'
import { escapeHtml } from './shared/emails/compose.ts'
import type { SubscriptionService } from './services/subscription_service.ts'
import type { EmailVerificationService } from './services/email_verification_service.ts'

/** Returns a small HTML page. The title and the text are plain text. */
function page(title: string, text: string, extraHtml = '') {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>${escapeHtml(title)}</title>
    <style>
      body { font-family: system-ui, sans-serif; color: #14171e; background: #f4f4f5; margin: 0; }
      main { max-width: 420px; margin: 96px auto; padding: 32px; background: #fff; border-radius: 8px; }
      h1 { font-size: 20px; margin: 0 0 12px; }
      p { font-size: 16px; line-height: 1.5; margin: 0 0 16px; color: #43454b; }
      button { font: inherit; padding: 8px 16px; border: 0; border-radius: 6px; background: #14171e; color: #fff; cursor: pointer; }
    </style>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(text)}</p>
      ${extraHtml}
    </main>
  </body>
</html>`
}

/** Reads the body of a JSON request or of an HTML form. */
async function readBody(c: Context): Promise<unknown> {
  const isJson = c.req.header('content-type')?.includes('application/json') === true
  return isJson ? c.req.json().catch(() => null) : c.req.parseBody()
}

/**
 * The routes that a subscriber uses: the signup, the confirmation link, and the
 * unsubscribe link. They are plain Hono routes and not Backlit resources.
 */
export function publicRoutes(services: {
  // Only the methods that the routes call, so a spec can give plain objects.
  subscriptions: Pick<SubscriptionService, 'subscribe' | 'findByUnsubscribeToken' | 'unsubscribe'>
  verification: Pick<EmailVerificationService, 'confirm'>
}) {
  const routes = new Hono()

  routes.post('/subscribe', async (c) => {
    const isJson = c.req.header('content-type')?.includes('application/json') === true
    const input = subscribeSchema.safeParse(await readBody(c))
    if (!input.success) {
      const message = 'Enter a valid email address.'
      return isJson
        ? c.json({ message }, 422)
        : c.html(page('The email address is not valid', message), 422)
    }

    try {
      await services.subscriptions.subscribe(input.data.email)
    } catch (error) {
      // The response stays the same. The editor can send the email again from
      // the subscriber list.
      console.error('The confirmation email was not sent.', error)
    }

    // One response for each address, thus the signup does not show which
    // addresses are subscribed.
    const message = 'Open the email that we sent you and confirm your subscription.'
    return isJson ? c.json({ message }) : c.html(page('Confirm your email address', message))
  })

  routes.get('/confirm/:token', async (c) => {
    const subscriber = await services.verification.confirm(c.req.param('token'))
    return subscriber === null
      ? c.html(
          page(
            'This link does not work',
            'The link is not valid or it is expired. Subscribe again to get a new link.'
          ),
          404
        )
      : c.html(
          page('Your subscription is confirmed', `${subscriber.email} now gets the newsletter.`)
        )
  })

  routes.get('/unsubscribe/:token', async (c) => {
    const subscriber = await services.subscriptions.findByUnsubscribeToken(c.req.param('token'))
    if (subscriber === null) {
      return c.html(page('This link does not work', 'The unsubscribe link is not valid.'), 404)
    }

    // A GET request changes nothing, because mail scanners open each link.
    return c.html(
      page(
        'Unsubscribe',
        `Stop the newsletter for ${subscriber.email}?`,
        '<form method="post"><button type="submit">Unsubscribe</button></form>'
      )
    )
  })

  // Also the target of the one-click `List-Unsubscribe-Post` header.
  routes.post('/unsubscribe/:token', async (c) => {
    const done = await services.subscriptions.unsubscribe(c.req.param('token'))
    return done
      ? c.html(page('You are unsubscribed', 'You get no more emails from this newsletter.'))
      : c.html(page('This link does not work', 'The unsubscribe link is not valid.'), 404)
  })

  return routes
}
