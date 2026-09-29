import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '../components/ui/button.tsx'
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from '../components/ui/button_group.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown_menu.tsx'
import { Input } from '../components/ui/input.tsx'
import { Icon } from '../icons/registry.tsx'

type Variant = 'default' | 'outline' | 'destructive' | 'destructive-outline'

/**
 * A split button: a click on the default runs it, and the chevron opens the
 * other actions. The default is not repeated in the menu. Filled buttons get
 * a separator, because they have no border to share.
 */
function SplitButton({
  variant,
  label,
  items,
  size = 'default',
}: {
  variant: Variant
  label: string
  items: string[]
  size?: 'default' | 'sm'
}) {
  const filled = variant === 'default' || variant === 'destructive'

  return (
    <ButtonGroup aria-label={label}>
      <Button variant={variant} size={size}>
        {label}
      </Button>
      {filled ? <ButtonGroupSeparator /> : null}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant={variant}
              size={size === 'sm' ? 'icon-sm' : 'icon'}
              aria-label={`More ${label.toLowerCase()} actions`}
            />
          }
        >
          <Icon name="caret-down" />
        </DropdownMenuTrigger>
        {/* The menu takes the width of its items, not of the chevron. */}
        <DropdownMenuContent align="end" className="w-auto min-w-48">
          {items.map((item) => (
            <DropdownMenuItem
              key={item}
              variant={variant.startsWith('destructive') ? 'destructive' : 'default'}
            >
              {item}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  )
}

const meta = {
  title: 'UI/Button Group',
  component: ButtonGroup,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof ButtonGroup>

export default meta
type Story = StoryObj<typeof meta>

/** Outline buttons share one border between them. */
export const Default: Story = {
  render: () => (
    <ButtonGroup aria-label="Job">
      <Button variant="outline">Promote</Button>
      <Button variant="outline">Move</Button>
      <Button variant="outline">Copy ID</Button>
    </ButtonGroup>
  ),
}

/** The split button in each variant an action can take. */
export const Split: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <SplitButton
        variant="default"
        label="Retry job"
        items={['Retry all failed in this queue', 'Retry with a new payload']}
      />
      <SplitButton
        variant="outline"
        label="Save"
        items={['Save and retry now', 'Save and close']}
      />
      <SplitButton
        variant="destructive"
        label="Drain queue"
        items={['Drain failed jobs only', 'Delete queue']}
      />
      <SplitButton
        variant="destructive-outline"
        label="Remove job"
        items={['Remove job and its logs']}
      />
    </div>
  ),
}

/** The small size, for a section header or a panel header. */
export const SplitSmall: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <SplitButton
        variant="default"
        size="sm"
        label="Retry job"
        items={['Retry all failed in this queue']}
      />
      <SplitButton variant="outline" size="sm" label="Export" items={['Export as JSON']} />
    </div>
  ),
}

/** A text part joins an input, such as a unit in front of a value. */
export const WithText: Story = {
  render: () => (
    <ButtonGroup className="w-72">
      <ButtonGroupText>Backoff</ButtonGroupText>
      <Input aria-label="Backoff in seconds" defaultValue="30" />
      <ButtonGroupText>s</ButtonGroupText>
    </ButtonGroup>
  ),
}

export const Vertical: Story = {
  render: () => (
    <ButtonGroup orientation="vertical" aria-label="Priority">
      <Button variant="outline" size="icon" aria-label="Raise priority">
        <Icon name="caret-up" />
      </Button>
      <Button variant="outline" size="icon" aria-label="Lower priority">
        <Icon name="caret-down" />
      </Button>
    </ButtonGroup>
  ),
}
