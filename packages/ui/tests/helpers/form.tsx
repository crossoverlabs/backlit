import type React from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'

/** Shows the current values of the form as JSON. */
function Values() {
  const values = useWatch()
  return <output data-testid="values">{JSON.stringify(values)}</output>
}

/**
 * A form for one test, with its initial values. It shows the current values
 * as JSON in the element with the test id `values`.
 */
export function TestForm({
  values,
  children,
}: {
  values: Record<string, unknown>
  children: React.ReactNode
}) {
  const form = useForm({ defaultValues: values })
  return (
    <FormProvider {...form}>
      {children}
      <Values />
    </FormProvider>
  )
}
