import type React from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'

/** Shows the current values of the form as JSON. */
function Values() {
  const values = useWatch()
  return <output data-testid="values">{JSON.stringify(values)}</output>
}

/**
 * Expose the current form values as JSON in the element with test ID `values`.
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
