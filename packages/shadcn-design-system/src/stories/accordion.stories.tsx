import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  CreditCardIcon,
  ShieldCheckIcon,
  TruckIcon,
} from "@phosphor-icons/react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"

const meta = {
  title: "UI/Accordion",
  component: Accordion,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="mx-auto w-full max-w-lg">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Accordion>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Accordion defaultValue={["shipping"]}>
      <AccordionItem value="shipping">
        <AccordionTrigger>How long does shipping take?</AccordionTrigger>
        <AccordionContent>
          Standard orders arrive in 3 to 5 business days. Express orders arrive
          the next business day.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="returns">
        <AccordionTrigger>What is the return policy?</AccordionTrigger>
        <AccordionContent>
          Return any item within 30 days of delivery. The item must be unused
          and in the original package.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="support">
        <AccordionTrigger>How do I contact support?</AccordionTrigger>
        <AccordionContent>
          Send a message from the help center. The team replies within one
          business day.
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
}

export const Multiple: Story = {
  render: () => (
    <Accordion multiple defaultValue={["billing", "security"]}>
      <AccordionItem value="billing">
        <AccordionTrigger>Billing</AccordionTrigger>
        <AccordionContent>
          Invoices are sent on the first day of each month.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="security">
        <AccordionTrigger>Security</AccordionTrigger>
        <AccordionContent>
          Two-factor authentication is available for all accounts.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="notifications">
        <AccordionTrigger>Notifications</AccordionTrigger>
        <AccordionContent>
          Select the events that send an email alert.
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
}

export const WithIcons: Story = {
  render: () => (
    <Accordion defaultValue={["delivery"]}>
      <AccordionItem value="delivery">
        <AccordionTrigger>
          <span className="flex items-center gap-2">
            <TruckIcon className="size-4 text-muted-foreground" />
            Delivery
          </span>
        </AccordionTrigger>
        <AccordionContent>
          Track each order from the shipments page.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="payments">
        <AccordionTrigger>
          <span className="flex items-center gap-2">
            <CreditCardIcon className="size-4 text-muted-foreground" />
            Payments
          </span>
        </AccordionTrigger>
        <AccordionContent>
          Cards, bank transfer, and wallet payments are accepted.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="warranty">
        <AccordionTrigger>
          <span className="flex items-center gap-2">
            <ShieldCheckIcon className="size-4 text-muted-foreground" />
            Warranty
          </span>
        </AccordionTrigger>
        <AccordionContent>
          All hardware includes a two-year limited warranty.
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
}

export const WithBadges: Story = {
  render: () => (
    <Accordion defaultValue={["open"]}>
      <AccordionItem value="open">
        <AccordionTrigger>
          <span className="flex items-center gap-2">
            Open tickets
            <Badge variant="info">8</Badge>
          </span>
        </AccordionTrigger>
        <AccordionContent>
          Eight tickets wait for a first reply.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="pending">
        <AccordionTrigger>
          <span className="flex items-center gap-2">
            Pending tickets
            <Badge variant="warning">3</Badge>
          </span>
        </AccordionTrigger>
        <AccordionContent>
          Three tickets wait for a customer answer.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="closed">
        <AccordionTrigger>
          <span className="flex items-center gap-2">
            Closed tickets
            <Badge variant="success">24</Badge>
          </span>
        </AccordionTrigger>
        <AccordionContent>
          Twenty-four tickets closed in the last seven days.
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
}

export const Disabled: Story = {
  render: () => (
    <Accordion defaultValue={["active"]}>
      <AccordionItem value="active">
        <AccordionTrigger>Active section</AccordionTrigger>
        <AccordionContent>This section opens and closes.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="locked" disabled>
        <AccordionTrigger>Locked section</AccordionTrigger>
        <AccordionContent>This section does not open.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
}
