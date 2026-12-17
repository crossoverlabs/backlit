import type React from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import type { Field } from '@usebacklit/protocol'
import { FieldInput, FieldValue } from '@usebacklit/ui'

/** The field and value to render in a story. */
export type FieldStoryProps = {
  field: Field
  value: unknown
  disabled?: boolean
}

/** Provide form state for a single input. */
function StoryForm({
  name,
  value,
  children,
}: {
  name: string
  value: unknown
  children: React.ReactNode
}): React.ReactElement {
  const form = useForm({ defaultValues: { [name]: value } })
  return <FormProvider {...form}>{children}</FormProvider>
}

/**
 * Render `FieldInput` inside a form for the input role. Use `FieldValue`
 * for the summary and detail roles.
 */
export function FieldStory({
  field,
  value,
  disabled = false,
}: FieldStoryProps): React.ReactElement {
  if (field.role === 'input') {
    return (
      <StoryForm name={field.name} value={value}>
        <FieldInput field={field} name={field.name} disabled={disabled} />
      </StoryForm>
    )
  }
  return <FieldValue field={field} value={value} />
}
