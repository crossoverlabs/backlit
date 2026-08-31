import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  CheckCircleIcon,
  InfoIcon,
  WarningCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"

const meta = {
  title: "UI/Alert",
  component: Alert,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "destructive", "success", "warning", "info"],
    },
  },
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Alert className="max-w-lg">
      <InfoIcon />
      <AlertTitle>Heads up!</AlertTitle>
      <AlertDescription>
        You can add components to your app using the CLI.
      </AlertDescription>
    </Alert>
  ),
}

export const Destructive: Story = {
  render: () => (
    <Alert variant="destructive" className="max-w-lg">
      <WarningCircleIcon />
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>
        Your session has expired. Please sign in again to continue.
      </AlertDescription>
    </Alert>
  ),
}

export const Success: Story = {
  render: () => (
    <Alert variant="success" className="max-w-lg">
      <CheckCircleIcon />
      <AlertTitle>Success</AlertTitle>
      <AlertDescription>
        Your changes have been saved and team members have been notified.
      </AlertDescription>
    </Alert>
  ),
}

export const Warning: Story = {
  render: () => (
    <Alert variant="warning" className="max-w-lg">
      <WarningIcon />
      <AlertTitle>Card expires soon</AlertTitle>
      <AlertDescription>
        Your card ends on 08 / 26. Update it to keep your plan active.
      </AlertDescription>
    </Alert>
  ),
}

export const Info: Story = {
  render: () => (
    <Alert variant="info" className="max-w-lg">
      <InfoIcon />
      <AlertTitle>New feature available</AlertTitle>
      <AlertDescription>
        You can now export reports as CSV from the dashboard.
      </AlertDescription>
    </Alert>
  ),
}

export const WithoutIcon: Story = {
  render: () => (
    <Alert className="max-w-lg">
      <AlertTitle>Update available</AlertTitle>
      <AlertDescription>
        A new version of Backlit Dashboard is ready to install.
      </AlertDescription>
    </Alert>
  ),
}

export const WithAction: Story = {
  render: () => (
    <Alert className="max-w-lg">
      <InfoIcon />
      <AlertTitle>Team invite pending</AlertTitle>
      <AlertDescription>
        Esther Howard has been invited but hasn&apos;t accepted yet.
      </AlertDescription>
      <AlertAction>
        <Button variant="outline" size="sm">
          Resend
        </Button>
      </AlertAction>
    </Alert>
  ),
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Alert>
        <InfoIcon />
        <AlertTitle>Default</AlertTitle>
        <AlertDescription>
          Use this for general information and neutral updates.
        </AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <WarningCircleIcon />
        <AlertTitle>Destructive</AlertTitle>
        <AlertDescription>
          Use this when something went wrong or needs immediate attention.
        </AlertDescription>
      </Alert>
      <Alert variant="success">
        <CheckCircleIcon />
        <AlertTitle>Success</AlertTitle>
        <AlertDescription>
          Use this to confirm an action completed successfully.
        </AlertDescription>
      </Alert>
      <Alert variant="warning">
        <WarningIcon />
        <AlertTitle>Warning</AlertTitle>
        <AlertDescription>
          Use this when the user must act soon to prevent a problem.
        </AlertDescription>
      </Alert>
      <Alert variant="info">
        <InfoIcon />
        <AlertTitle>Info</AlertTitle>
        <AlertDescription>
          Use this for tips, news and other helpful details.
        </AlertDescription>
      </Alert>
    </div>
  ),
}
