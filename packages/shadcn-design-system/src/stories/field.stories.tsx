import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '../components/ui/button.tsx'
import { Checkbox } from '../components/ui/checkbox.tsx'
import {
  Field,
  FieldActions,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '../components/ui/field.tsx'
import { Input } from '../components/ui/input.tsx'
import { Textarea } from '../components/ui/textarea.tsx'

const meta = {
  title: 'UI/Field',
  component: Field,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    orientation: {
      control: 'select',
      options: ['vertical', 'horizontal', 'responsive'],
    },
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Field>
      <FieldLabel htmlFor="name">Name</FieldLabel>
      <Input id="name" placeholder="Jane Cooper" />
      <FieldDescription>Your display name on the dashboard.</FieldDescription>
    </Field>
  ),
}

export const WithError: Story = {
  render: () => (
    <Field data-invalid={true}>
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input id="email" type="email" defaultValue="not-an-email" aria-invalid />
      <FieldError>Please enter a valid email address.</FieldError>
    </Field>
  ),
}

export const WithMultipleErrors: Story = {
  render: () => (
    <Field data-invalid={true}>
      <FieldLabel htmlFor="password">Password</FieldLabel>
      <Input id="password" type="password" defaultValue="abc" aria-invalid />
      <FieldError
        errors={[
          { message: 'Password must be at least 8 characters.' },
          { message: 'Password must include a number.' },
          { message: 'Password must include a number.' },
        ]}
      />
    </Field>
  ),
}

export const Horizontal: Story = {
  render: () => (
    <Field orientation="horizontal">
      <FieldLabel htmlFor="notifications">Email notifications</FieldLabel>
      <Checkbox id="notifications" defaultChecked />
    </Field>
  ),
}

export const WithTextarea: Story = {
  render: () => (
    <Field>
      <FieldLabel htmlFor="bio">Bio</FieldLabel>
      <Textarea id="bio" placeholder="Tell us about yourself..." rows={4} />
      <FieldDescription>Brief description for your profile. Max 200 characters.</FieldDescription>
    </Field>
  ),
}

export const FieldGroupExample: Story = {
  render: () => (
    <FieldGroup className="gap-6">
      <Field>
        <FieldLabel htmlFor="first-name">First name</FieldLabel>
        <Input id="first-name" placeholder="Jane" />
      </Field>
      <Field>
        <FieldLabel htmlFor="last-name">Last name</FieldLabel>
        <Input id="last-name" placeholder="Cooper" />
      </Field>
      <Field>
        <FieldLabel htmlFor="group-email">Email</FieldLabel>
        <Input id="group-email" type="email" placeholder="jane@example.com" />
        <FieldDescription>We&apos;ll never share your email with anyone else.</FieldDescription>
      </Field>
    </FieldGroup>
  ),
}

/** A form that ends with its controls: they sit at the end and keep their width. */
export const WithActions: Story = {
  render: () => (
    <FieldGroup className="max-w-md">
      <Field>
        <FieldLabel htmlFor="note-body">Internal note</FieldLabel>
        <Textarea id="note-body" placeholder="Only agents see a note." />
      </Field>
      <FieldActions>
        <Button variant="outline">Clear</Button>
        <Button>Add note</Button>
      </FieldActions>
    </FieldGroup>
  ),
}

export const FieldSetExample: Story = {
  render: () => (
    <FieldSet>
      <FieldLegend>Account details</FieldLegend>
      <FieldGroup className="gap-6">
        <Field>
          <FieldLabel htmlFor="username">Username</FieldLabel>
          <Input id="username" defaultValue="jane.cooper" />
        </Field>
        <Field>
          <FieldLabel htmlFor="set-email">Email</FieldLabel>
          <Input id="set-email" type="email" defaultValue="jane@example.com" />
        </Field>
      </FieldGroup>
    </FieldSet>
  ),
}

export const WithSeparator: Story = {
  render: () => (
    <FieldGroup className="gap-6">
      <Field>
        <FieldLabel htmlFor="login-email">Email</FieldLabel>
        <Input id="login-email" type="email" placeholder="name@example.com" />
      </Field>
      <Field>
        <FieldLabel htmlFor="login-password">Password</FieldLabel>
        <Input id="login-password" type="password" />
      </Field>
      <FieldSeparator>or continue with</FieldSeparator>
      <Field orientation="horizontal">
        <FieldLabel htmlFor="remember">Remember me</FieldLabel>
        <Checkbox id="remember" />
      </Field>
    </FieldGroup>
  ),
}

export const WithFieldContent: Story = {
  render: () => (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor="marketing">Marketing emails</FieldLabel>
        <FieldDescription>Receive emails about new products and features.</FieldDescription>
      </FieldContent>
      <Checkbox id="marketing" />
    </Field>
  ),
}

export const Responsive: Story = {
  render: () => (
    <FieldGroup className="w-full max-w-md gap-6">
      <Field orientation="responsive">
        <FieldLabel htmlFor="responsive-name">Full name</FieldLabel>
        <Input id="responsive-name" placeholder="Jane Cooper" />
      </Field>
      <Field orientation="responsive">
        <FieldLabel htmlFor="responsive-phone">Phone</FieldLabel>
        <Input id="responsive-phone" type="tel" placeholder="+1 (555) 000-0000" />
      </Field>
    </FieldGroup>
  ),
  decorators: [
    (Story) => (
      <div className="w-full max-w-md">
        <Story />
      </div>
    ),
  ],
}

export const Disabled: Story = {
  render: () => (
    <Field data-disabled={true}>
      <FieldLabel htmlFor="disabled-field">Company</FieldLabel>
      <Input id="disabled-field" defaultValue="Backlit Inc." disabled />
      <FieldDescription>This field cannot be edited.</FieldDescription>
    </Field>
  ),
}
