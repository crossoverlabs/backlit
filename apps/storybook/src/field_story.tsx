import type React from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import type { Field } from '@usebacklit/protocol'
import { FieldInput, FieldValue } from '@usebacklit/ui'

/** The props of one story: a field node as the server sends it, and its value. */
export type FieldStoryProps = {
  field: Field
  value: unknown
  disabled?: boolean
}

/** A form that holds the value of one field, as a form block holds it. */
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
 * Renders a field as an app renders it: `FieldInput` inside a form for the
 * input role, and `FieldValue` for each other role.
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
