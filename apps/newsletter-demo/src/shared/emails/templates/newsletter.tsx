// Get the full source code, including the theme and Tailwind config:
// https://github.com/resend/react-email/tree/canary/apps/demo/emails

import { Body, Container, Head, Heading, Html, Link, Section, Tailwind, Text } from 'react-email'
import { emailTailwindConfig } from './theme.ts'

/**
 * The shell of a newsletter email. The build renders it one time with a
 * placeholder in each prop, and the compose module fills the placeholders for
 * each send. Thus no send and no preview runs Tailwind.
 *
 * It has the look of the application: a white card on the warm page, the
 * newsletter name above the subject, the subject in the display font, and the
 * footer below a line.
 */
export const NewsletterEmail = ({
  subject,
  previewText,
  body,
  newsletterName,
  postalAddress,
  unsubscribeUrl,
}: {
  subject: string
  previewText: string
  /** The position of the rendered Markdown body. */
  body: string
  newsletterName: string
  postalAddress: string
  unsubscribeUrl: string
}) => (
  <Tailwind config={emailTailwindConfig}>
    <Html lang="en">
      {/* No web font is loaded. A font that arrives after the document has
          painted reflows the text, which the preview shows as a flicker; the
          Tailwind config's own stack draws the mail instead. */}
      <Head />

      <Body className="bg-page m-0 font-sans">
        {/* The inbox shows this text after the subject. The Preview component
            is not used, because it calculates its padding from the length of
            the text, and the text here is a placeholder. */}
        <div
          data-skip-in-text
          style={{
            display: 'none',
            overflow: 'hidden',
            lineHeight: '1px',
            opacity: 0,
            maxHeight: 0,
            maxWidth: 0,
          }}
        >
          {previewText}
        </div>
        <Container className="mobile:my-0 mx-auto my-8 w-full max-w-[640px]">
          <Section className="bg-card border-border mobile:rounded-none mobile:px-6 mobile:py-8 rounded-[16px] border border-solid px-12 py-11 text-left">
            <Text className="font-13 text-fg-2 m-0 mb-4 font-sans">{newsletterName}</Text>
            <Heading as="h1" className="font-32 text-fg m-0 mb-4 font-serif">
              {subject}
            </Heading>

            {body}

            {/* Footer */}
            <Section className="border-rule mt-4 border-0 border-t border-solid pt-5">
              <Text className="font-12 text-fg-3 m-0 mb-2 font-sans">
                You get this email because you subscribed to {newsletterName}.
              </Text>
              <Text className="font-12 text-fg-3 m-0 mb-2 font-sans">{postalAddress}</Text>
              <Text className="font-12 text-fg-3 m-0 font-sans">
                <Link href={unsubscribeUrl} className="text-fg-3 underline">
                  Unsubscribe
                </Link>{' '}
                from {newsletterName}.
              </Text>
            </Section>
          </Section>
        </Container>
      </Body>
    </Html>
  </Tailwind>
)

export default NewsletterEmail
