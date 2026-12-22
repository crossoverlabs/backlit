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
  const minimal = <Callout title="Scheduled maintenance" />
  const full = (
    <Callout
      title={<span>Payment failed</span>}
      description="The bank declined the last charge."
      tone="brand"
      role="alert"
      id="billing-callout"
      className="mt-4"
    />
  )
  const optionalUndefined = (
    <Callout title="Scheduled maintenance" description={undefined} tone={undefined} />
  )

  expectTypeOf(minimal).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(full).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(optionalUndefined).toEqualTypeOf<React.JSX.Element>()
})

test('Callout refuses missing title, children, and non-string tone', () => {
  // @ts-expect-error title is required
  const missingTitle = <Callout description="Only a description" />
  // @ts-expect-error children are excluded from Callout props
  const withChildren = <Callout title="Scheduled maintenance">Body</Callout>
  // @ts-expect-error tone must be a string or undefined
  const invalidTone = <Callout title="Scheduled maintenance" tone={42} />

  expectTypeOf(missingTitle).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(withChildren).toEqualTypeOf<React.JSX.Element>()
  expectTypeOf(invalidTone).toEqualTypeOf<React.JSX.Element>()
})
