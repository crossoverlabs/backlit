/** The placeholders that the editor can write in the subject and the body. */
export type ConfirmationPlaceholders = {
  newsletter_name: string
  confirm_url: string
}

/** The subject of the confirmation email until the editor saves a subject. */
export const DEFAULT_CONFIRMATION_SUBJECT = 'Confirm your subscription to {{newsletter_name}}'

/** The Markdown body of the confirmation email until the editor saves a body. */
export const DEFAULT_CONFIRMATION_BODY = `## Confirm your subscription

You asked to subscribe to {{newsletter_name}}. Confirm your email address to get the newsletter.

[Confirm your subscription]({{confirm_url}})

The link stops working after 24 hours. If you did not ask to subscribe, ignore this email.
`

/** Matches one placeholder. Spaces inside the braces are permitted. */
function placeholder(name: keyof ConfirmationPlaceholders) {
  return new RegExp(`\\{\\{\\s*${name}\\s*\\}\\}`, 'g')
}

/** Tells if the text contains the placeholder one time or more. */
export function hasPlaceholder(text: string, name: keyof ConfirmationPlaceholders) {
  return placeholder(name).test(text)
}

/** Replaces each placeholder with its value. Unknown placeholders stay as text. */
export function fillPlaceholders(text: string, values: ConfirmationPlaceholders) {
  return text
    .replace(placeholder('newsletter_name'), () => values.newsletter_name)
    .replace(placeholder('confirm_url'), () => values.confirm_url)
}
