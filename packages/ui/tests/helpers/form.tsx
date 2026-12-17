import type React from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'

/** Shows the current values of the form as JSON. */
function FormValuesOutput() {
  const values = useWatch()
  return <output data-testid="values">{JSON.stringify(values)}</output>
}

/**
 * Expose the current form values as JSON in the element with test ID `values`.
 */
export function TestForm({
  defaultValues,
  children,
}: {
  defaultValues: Record<string, unknown>
  children: React.ReactNode
}) {
  const form = useForm({ defaultValues })
  return (
    <FormProvider {...form}>
      {children}
      <FormValuesOutput />
    </FormProvider>
  )
}
