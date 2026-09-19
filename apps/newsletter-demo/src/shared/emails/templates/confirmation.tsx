import { Body, Container, Head, Html, Section, Tailwind, Text } from 'react-email'
import { emailTailwindConfig } from './theme.ts'

/**
 * The shell of the confirmation email. The build renders it one time with a
 * placeholder in each prop, and the compose module fills the placeholders for
 * each send. The editor writes the body on the Confirmation email settings page.
 *
 * It has the look of the newsletter email. There is no unsubscribe line,
 * because the person is not a subscriber yet.
 */
export const ConfirmationEmail = ({
  body,
  newsletterName,
  postalAddress,
}: {
  /** The position of the rendered Markdown body. */
  body: string
  newsletterName: string
  postalAddress: string
}) => (
  <Tailwind config={emailTailwindConfig}>
    <Html lang="en">
      <Head />

      <Body className="bg-page m-0 font-sans">
        <Container className="mobile:my-0 mx-auto my-8 w-full max-w-[640px]">
          <Section className="bg-card border-border mobile:rounded-none mobile:px-6 mobile:py-8 rounded-[16px] border border-solid px-12 py-11 text-left">
            <Text className="font-13 text-fg-2 m-0 mb-4 font-sans">{newsletterName}</Text>

            {body}

            {/* Footer */}
            <Section className="border-rule mt-4 border-0 border-t border-solid pt-5">
              <Text className="font-12 text-fg-3 m-0 mb-2 font-sans">
                You get this email because this address was entered in the signup form of{' '}
                {newsletterName}.
              </Text>
              <Text className="font-12 text-fg-3 m-0 font-sans">{postalAddress}</Text>
            </Section>
          </Section>
        </Container>
      </Body>
    </Html>
  </Tailwind>
)

export default ConfirmationEmail
