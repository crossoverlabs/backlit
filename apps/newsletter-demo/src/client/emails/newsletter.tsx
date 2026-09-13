// Get the full source code, including the theme and Tailwind config:
// https://github.com/resend/react-email/tree/canary/apps/demo/emails

import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Markdown,
  Preview,
  Row,
  Section,
  Tailwind,
  Text,
} from 'react-email'
import { barebonesBoxedTailwindConfig } from './theme.ts'
import { BarebonesFonts } from './theme-fonts.tsx'

const baseUrl = 'https://raw.githubusercontent.com/resend/react-email/canary/apps/demo/emails'
const companyName = 'Backlit'
const url = 'https://example.com/'

export const NewsletterEmail = ({
  subject,
  previewText,
  bodyMarkdown,
}: {
  subject: string
  previewText: string
  bodyMarkdown: string
}) => (
  <Tailwind config={barebonesBoxedTailwindConfig}>
    <Html lang="en">
      <Head>
        <BarebonesFonts />
      </Head>

      <Body className="bg-bg-2 m-0 text-center font-sans">
        <Preview>{previewText}</Preview>
        <Container className="mobile:mt-0 mx-auto mt-8 w-full max-w-[640px]">
          <Section>
            <Section className="bg-bg mobile:px-2 px-6 py-4">
              <Section className="mb-3 px-6">
                <Row>
                  <Column className="w-1/2 py-[7px] align-middle">
                    <Row>
                      <Column className="w-[32px] align-middle">
                        <Img
                          src={`${baseUrl}/static/shared/logo-black.png`}
                          alt=""
                          width={23}
                          className="block"
                        />
                      </Column>
                    </Row>
                  </Column>
                  <Column align="right" className="w-1/2 py-[7px] align-middle">
                    <Text className="font-13 m-0 text-right font-sans">
                      <span className="text-fg-3">{companyName}</span>
                    </Text>
                  </Column>
                </Row>
              </Section>

              <Section className="bg-bg-2 mobile:px-6 mobile:py-12 rounded-[8px] px-[40px] py-20 text-left">
                <Section className="mb-8">
                  <Heading as="h1" className="font-28 text-fg m-0 text-left font-sans">
                    {subject || 'Untitled draft'}
                  </Heading>
                </Section>

                <Markdown
                  markdownContainerStyles={{
                    color: '#43454B',
                    fontFamily: 'Inter, system-ui, Arial, sans-serif',
                    fontSize: '16px',
                    lineHeight: '1.5',
                    maxWidth: '420px',
                    textAlign: 'left',
                  }}
                  markdownCustomStyles={{
                    h1: {
                      color: '#14171E',
                      fontSize: '24px',
                      fontWeight: 600,
                      lineHeight: '1.3',
                      margin: '0 0 24px',
                    },
                    h2: {
                      color: '#14171E',
                      fontSize: '20px',
                      fontWeight: 600,
                      lineHeight: '1.3',
                      margin: '32px 0 16px',
                    },
                    h3: {
                      color: '#14171E',
                      fontSize: '18px',
                      fontWeight: 600,
                      lineHeight: '1.5',
                      margin: '24px 0 12px',
                    },
                    p: {
                      fontSize: '16px',
                      fontWeight: 420,
                      letterSpacing: '-0.048px',
                      lineHeight: '1.5',
                      margin: '0 0 24px',
                    },
                    li: { fontSize: '16px', lineHeight: '1.5', margin: '0 0 8px' },
                    ul: { paddingLeft: '24px', margin: '0 0 24px' },
                    ol: { paddingLeft: '24px', margin: '0 0 24px' },
                    link: { color: '#14171E', textDecoration: 'underline' },
                    image: { maxWidth: '100%', height: 'auto' },
                    hr: { border: 'none', borderTop: '1px solid #E4E4E7', margin: '32px 0' },
                  }}
                >
                  {bodyMarkdown}
                </Markdown>

                <Text className="font-16 text-fg-2 mt-0 mb-6 max-w-[420px] text-left font-sans">
                  <Link href={url} className="text-fg">
                    Open your account
                  </Link>
                </Text>

                <Text className="font-13 text-fg-3 mt-8 mb-0 text-left font-sans">
                  Thanks,
                  <br />
                  The {companyName} Team
                </Text>
              </Section>

              {/* Footer */}
              <Section className="bg-bg">
                <Row>
                  <Column className="px-6 py-10 text-center">
                    <Text className="font-13 text-fg-3 mx-auto mt-0 mb-8 max-w-[280px] text-center font-sans">
                      Product news and updates from {companyName}.
                    </Text>

                    <Section className="mb-8">
                      <Link href="https://example.com/" className="inline-block px-2 align-middle">
                        <Img
                          src={`${baseUrl}/static/shared/social-x-black.png`}
                          alt="X"
                          width={18}
                          className="block"
                        />
                      </Link>
                      <Link href="https://example.com/" className="inline-block px-2 align-middle">
                        <Img
                          src={`${baseUrl}/static/shared/social-in-black.png`}
                          alt="LinkedIn"
                          width={18}
                          className="block"
                        />
                      </Link>
                      <Link href="https://example.com/" className="inline-block px-2 align-middle">
                        <Img
                          src={`${baseUrl}/static/shared/social-yt-black.png`}
                          alt="YouTube"
                          width={18}
                          className="block"
                        />
                      </Link>
                      <Link href="https://example.com/" className="inline-block px-2 align-middle">
                        <Img
                          src={`${baseUrl}/static/shared/social-gh-black.png`}
                          alt="GitHub"
                          width={18}
                          className="block"
                        />
                      </Link>
                    </Section>

                    <Text className="font-11 text-fg-3 mt-4 mb-5 text-center font-sans">
                      123 Market Street, Floor 1
                      <br />
                      Tech City, CA, 94102
                    </Text>
                    <Text className="font-11 text-fg-3 m-0 text-center font-sans">
                      <Link href="https://example.com/" className="text-fg-3">
                        Unsubscribe
                      </Link>{' '}
                      from {companyName} marketing emails.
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
