// Get the full source code, including the theme and Tailwind config:
// https://github.com/resend/react-email/tree/canary/apps/demo/emails

import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Row,
  Section,
  Tailwind,
  Text,
} from 'react-email'
import { barebonesBoxedTailwindConfig } from './theme.ts'

/**
 * The shell of a newsletter email. The build renders it one time with a
 * placeholder in each prop, and the compose module fills the placeholders for
 * each send. Thus no send and no preview runs Tailwind.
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
  <Tailwind config={barebonesBoxedTailwindConfig}>
    <Html lang="en">
      {/* No web font is loaded. A font that arrives after the document has
          painted reflows the text, which the preview shows as a flicker; the
          Tailwind config's own stack draws the mail instead. */}
      <Head />

      <Body className="bg-bg-2 m-0 text-center font-sans">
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
        <Container className="mobile:mt-0 mx-auto mt-8 w-full max-w-[640px]">
          <Section>
            <Section className="bg-bg mobile:px-2 px-6 py-4">
              <Section className="mb-3 px-6">
                <Row>
                  <Column className="py-[7px] align-middle">
                    <Text className="font-13 text-fg m-0 text-left font-sans font-semibold">
                      {newsletterName}
                    </Text>
                  </Column>
                </Row>
              </Section>

              <Section className="bg-bg-2 mobile:px-6 mobile:py-12 rounded-[8px] px-[40px] py-20 text-left">
                <Section className="mb-8">
                  <Heading as="h1" className="font-28 text-fg m-0 text-left font-sans">
                    {subject}
                  </Heading>
                </Section>

                {body}
              </Section>

              {/* Footer */}
              <Section className="bg-bg">
                <Row>
                  <Column className="px-6 py-10 text-center">
                    <Text className="font-13 text-fg-3 mx-auto mt-0 mb-8 max-w-[280px] text-center font-sans">
                      You get this email because you subscribed to {newsletterName}.
                    </Text>

                    <Text className="font-11 text-fg-3 mt-4 mb-5 text-center font-sans">
                      {postalAddress}
                    </Text>
                    <Text className="font-11 text-fg-3 m-0 text-center font-sans">
                      <Link href={unsubscribeUrl} className="text-fg-3">
                        Unsubscribe
                      </Link>{' '}
                      from {newsletterName}.
                    </Text>
                  </Column>
                </Row>
              </Section>
            </Section>
          </Section>
        </Container>
      </Body>
    </Html>
  </Tailwind>
)

export default NewsletterEmail
