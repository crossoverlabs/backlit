import type { Meta, StoryObj } from "@storybook/react-vite"

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar"

const members = [
  {
    name: "Jane Cooper",
    initials: "JC",
    image: "https://picsum.photos/seed/jane-cooper/96/96",
  },
  {
    name: "John Smith",
    initials: "JS",
    image: "https://picsum.photos/seed/john-smith/96/96",
  },
  {
    name: "Esther Howard",
    initials: "EH",
    image: "https://picsum.photos/seed/esther-howard/96/96",
  },
  {
    name: "Robert Fox",
    initials: "RF",
    image: "https://picsum.photos/seed/robert-fox/96/96",
  },
]

const meta = {
  title: "UI/Avatar",
  component: Avatar,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    size: {
      control: "select",
      options: ["default", "sm", "lg"],
    },
  },
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Avatar>
      <AvatarImage src={members[0].image} alt={members[0].name} />
      <AvatarFallback>{members[0].initials}</AvatarFallback>
    </Avatar>
  ),
}

export const Fallback: Story = {
  render: () => (
    <Avatar>
      <AvatarImage src="/missing-avatar.png" alt="Jane Cooper" />
      <AvatarFallback>JC</AvatarFallback>
    </Avatar>
  ),
}

export const InitialsOnly: Story = {
  render: () => (
    <Avatar>
      <AvatarFallback>JC</AvatarFallback>
    </Avatar>
  ),
}

const coloredInitials = [
  "AF",
  "JC",
  "JS",
  "CB",
  "MM",
  "SR",
  "EH",
  "RF",
  "GH",
  "DL",
]

export const ColoredInitials: Story = {
  render: () => (
    <div className="flex max-w-md flex-wrap items-center justify-center gap-3">
      {coloredInitials.map((initials) => (
        <Avatar key={initials}>
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
      ))}
    </div>
  ),
  parameters: {
    layout: "padded",
  },
}

export const Small: Story = {
  render: () => (
    <Avatar size="sm">
      <AvatarImage src={members[0].image} alt={members[0].name} />
      <AvatarFallback>{members[0].initials}</AvatarFallback>
    </Avatar>
  ),
}

export const Large: Story = {
  render: () => (
    <Avatar size="lg">
      <AvatarImage src={members[0].image} alt={members[0].name} />
      <AvatarFallback>{members[0].initials}</AvatarFallback>
    </Avatar>
  ),
}

export const WithBadge: Story = {
  render: () => (
    <Avatar>
      <AvatarImage src={members[0].image} alt={members[0].name} />
      <AvatarFallback>{members[0].initials}</AvatarFallback>
      <AvatarBadge className="bg-success" />
    </Avatar>
  ),
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar size="sm">
        <AvatarImage src={members[0].image} alt={members[0].name} />
        <AvatarFallback>{members[0].initials}</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarImage src={members[1].image} alt={members[1].name} />
        <AvatarFallback>{members[1].initials}</AvatarFallback>
      </Avatar>
      <Avatar size="lg">
        <AvatarImage src={members[2].image} alt={members[2].name} />
        <AvatarFallback>{members[2].initials}</AvatarFallback>
      </Avatar>
    </div>
  ),
}

export const Group: Story = {
  render: () => (
    <AvatarGroup>
      {members.map((member) => (
        <Avatar key={member.name}>
          <AvatarImage src={member.image} alt={member.name} />
          <AvatarFallback>{member.initials}</AvatarFallback>
        </Avatar>
      ))}
    </AvatarGroup>
  ),
}

export const GroupWithCount: Story = {
  render: () => (
    <AvatarGroup>
      {members.slice(0, 3).map((member) => (
        <Avatar key={member.name}>
          <AvatarImage src={member.image} alt={member.name} />
          <AvatarFallback>{member.initials}</AvatarFallback>
        </Avatar>
      ))}
      <AvatarGroupCount>+3</AvatarGroupCount>
    </AvatarGroup>
  ),
}

export const InContext: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar>
        <AvatarImage src={members[0].image} alt={members[0].name} />
        <AvatarFallback>{members[0].initials}</AvatarFallback>
      </Avatar>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">Jane Cooper</span>
        <span className="text-xs text-muted-foreground">jane.cooper@backlit.com</span>
      </div>
    </div>
  ),
}
