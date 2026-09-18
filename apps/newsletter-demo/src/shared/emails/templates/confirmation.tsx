import { Body, Column, Container, Head, Html, Row, Section, Tailwind, Text } from 'react-email'
import { barebonesBoxedTailwindConfig } from './theme.ts'

/**
 * The shell of the confirmation email. The build renders it one time with a
 * placeholder in each prop, and the compose module fills the placeholders for
 * each send. The editor writes the body on the Confirmation email settings page.
 *
 * There is no unsubscribe line, because the person is not a subscriber yet.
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
  <Tailwind config={barebonesBoxedTailwindConfig}>
    <Html lang="en">
      <Head />

      <Body className="bg-bg-2 m-0 text-center font-sans">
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
                {body}
              </Section>

              {/* Footer */}
              <Section className="bg-bg">
                <Row>
                  <Column className="px-6 py-10 text-center">
                    <Text className="font-13 text-fg-3 mx-auto mt-0 mb-8 max-w-[280px] text-center font-sans">
                      You get this email because this address was entered in the signup form of{' '}
                      {newsletterName}.
                    </Text>

                    <Text className="font-11 text-fg-3 m-0 text-center font-sans">
                      {postalAddress}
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

export default ConfirmationEmail
