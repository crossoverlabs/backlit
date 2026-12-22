import type * as React from 'react'
import { expectTypeOf, test } from 'vitest'

import { Callout } from '../../src/main.ts'

test('Callout takes title, optional description, optional tone, and standard div props', () => {
  expectTypeOf<React.ComponentProps<typeof Callout>>().toEqualTypeOf<
    Omit<React.ComponentProps<'div'>, 'title' | 'children'> & {
      title: React.ReactNode
      description?: React.ReactNode
      tone?: string | undefined
    }
  >()
})

test('Callout accepts plain props, ReactNode content, and custom tone strings', () => {
  const minimalCallout = <Callout title="Scheduled maintenance" />
  const fullCallout = (
    <Callout
      title={<span>Payment failed</span>}
      description="The bank declined the last charge."
      tone="brand"
      role="alert"
      id="billing-callout"
      className="mt-4"
    />
  )
  const calloutWithUndefinedOptionals = (
    <Callout title="Scheduled maintenance" description={undefined} tone={undefined} />
  )

  expectTypeOf(minimalCallout).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(fullCallout).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(calloutWithUndefinedOptionals).toEqualTypeOf<React.JSX.Element>()
})

test('Callout refuses missing title, children, and non-string tone', () => {
  // @ts-expect-error title is required
  const calloutWithoutTitle = <Callout description="Only a description" />
  // @ts-expect-error children are excluded from Callout props
  const calloutWithChildren = <Callout title="Scheduled maintenance">Body</Callout>
  // @ts-expect-error tone must be a string or undefined
  const calloutWithInvalidTone = <Callout title="Scheduled maintenance" tone={42} />

  expectTypeOf(calloutWithoutTitle).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(calloutWithChildren).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(calloutWithInvalidTone).toEqualTypeOf<React.JSX.Element>()
})
