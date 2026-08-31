import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  BellIcon,
  CodeIcon,
  EyeIcon,
  GearIcon,
  HouseIcon,
  LockIcon,
  UserIcon,
} from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const meta = {
  title: "UI/Tabs",
  component: Tabs,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Tabs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="home">
      <TabsList>
        <TabsTrigger value="home">Home</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="home">
        Manage your home dashboard and quick actions.
      </TabsContent>
      <TabsContent value="settings">
        Update your account preferences and profile settings.
      </TabsContent>
    </Tabs>
  ),
}

export const Line: Story = {
  render: () => (
    <Tabs defaultValue="overview">
      <TabsList variant="line">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="analytics">Analytics</TabsTrigger>
        <TabsTrigger value="reports">Reports</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        View your dashboard metrics and key performance indicators.
      </TabsContent>
      <TabsContent value="analytics">
        Detailed analytics and insights about your data.
      </TabsContent>
      <TabsContent value="reports">
        Generate and view custom reports.
      </TabsContent>
    </Tabs>
  ),
}

export const WithIcons: Story = {
  render: () => (
    <Tabs defaultValue="preview">
      <TabsList>
        <TabsTrigger value="preview">
          <EyeIcon data-icon="inline-start" />
          Preview
        </TabsTrigger>
        <TabsTrigger value="code">
          <CodeIcon data-icon="inline-start" />
          Code
        </TabsTrigger>
      </TabsList>
      <TabsContent value="preview">
        Preview your component in the canvas.
      </TabsContent>
      <TabsContent value="code">
        View and edit the component source code.
      </TabsContent>
    </Tabs>
  ),
}

export const WithBadges: Story = {
  render: () => (
    <Tabs defaultValue="inbox">
      <TabsList>
        <TabsTrigger value="inbox">
          Inbox
          <Badge variant="secondary">12</Badge>
        </TabsTrigger>
        <TabsTrigger value="drafts">
          Drafts
          <Badge variant="secondary">3</Badge>
        </TabsTrigger>
        <TabsTrigger value="archive">
          Archive
          <Badge variant="secondary">128</Badge>
        </TabsTrigger>
      </TabsList>
      <TabsContent value="inbox">
        You have 12 unread messages in your inbox.
      </TabsContent>
      <TabsContent value="drafts">3 drafts wait for review.</TabsContent>
      <TabsContent value="archive">128 messages are archived.</TabsContent>
    </Tabs>
  ),
}

export const LineWithBadges: Story = {
  render: () => (
    <Tabs defaultValue="inbox">
      <TabsList variant="line">
        <TabsTrigger value="inbox">
          Inbox
          <Badge variant="secondary">12</Badge>
        </TabsTrigger>
        <TabsTrigger value="drafts">
          Drafts
          <Badge variant="secondary">3</Badge>
        </TabsTrigger>
        <TabsTrigger value="archive">
          Archive
          <Badge variant="secondary">128</Badge>
        </TabsTrigger>
      </TabsList>
      <TabsContent value="inbox">
        You have 12 unread messages in your inbox.
      </TabsContent>
      <TabsContent value="drafts">3 drafts wait for review.</TabsContent>
      <TabsContent value="archive">128 messages are archived.</TabsContent>
    </Tabs>
  ),
}

export const Disabled: Story = {
  render: () => (
    <Tabs defaultValue="home">
      <TabsList>
        <TabsTrigger value="home">
          <HouseIcon data-icon="inline-start" />
          Home
        </TabsTrigger>
        <TabsTrigger value="settings" disabled>
          <GearIcon data-icon="inline-start" />
          Settings
        </TabsTrigger>
      </TabsList>
      <TabsContent value="home">
        Welcome home. Settings tab is currently disabled.
      </TabsContent>
      <TabsContent value="settings">
        Settings content is unavailable.
      </TabsContent>
    </Tabs>
  ),
}

export const Vertical: Story = {
  render: () => (
    <Tabs defaultValue="account" orientation="vertical" className="w-full max-w-md">
      <TabsList>
        <TabsTrigger value="account">
          <UserIcon data-icon="inline-start" />
          Account
        </TabsTrigger>
        <TabsTrigger value="password">
          <LockIcon data-icon="inline-start" />
          Password
        </TabsTrigger>
        <TabsTrigger value="notifications">
          <BellIcon data-icon="inline-start" />
          Notifications
        </TabsTrigger>
      </TabsList>
      <TabsContent value="account">
        Manage your account preferences and profile information.
      </TabsContent>
      <TabsContent value="password">
        Update your password to keep your account secure.
      </TabsContent>
      <TabsContent value="notifications">
        Configure how you receive notifications and alerts.
      </TabsContent>
    </Tabs>
  ),
}

export const VerticalLine: Story = {
  render: () => (
    <Tabs
      defaultValue="account"
      orientation="vertical"
      className="w-full max-w-md"
    >
      <TabsList variant="line">
        <TabsTrigger value="account">
          <UserIcon data-icon="inline-start" />
          Account
        </TabsTrigger>
        <TabsTrigger value="password">
          <LockIcon data-icon="inline-start" />
          Password
        </TabsTrigger>
        <TabsTrigger value="notifications">
          <BellIcon data-icon="inline-start" />
          Notifications
        </TabsTrigger>
      </TabsList>
      <TabsContent value="account">
        Manage your account preferences and profile information.
      </TabsContent>
      <TabsContent value="password">
        Update your password to keep your account secure.
      </TabsContent>
      <TabsContent value="notifications">
        Configure how you receive notifications and alerts.
      </TabsContent>
    </Tabs>
  ),
}

export const VariantsComparison: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <Tabs defaultValue="overview">
        <TabsList variant="default">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">Default variant tabs.</TabsContent>
        <TabsContent value="analytics">Analytics content.</TabsContent>
      </Tabs>
      <Tabs defaultValue="overview">
        <TabsList variant="line">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">Line variant tabs.</TabsContent>
        <TabsContent value="analytics">Analytics content.</TabsContent>
      </Tabs>
    </div>
  ),
}
