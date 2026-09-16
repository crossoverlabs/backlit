import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxStatus,
  ComboboxValue,
  useComboboxAnchor,
} from '../components/ui/combobox.tsx'

const frameworks = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro']

const timezones = [
  {
    value: 'Americas',
    items: [
      'Eastern Standard Time (EST)',
      'Central Standard Time (CST)',
      'Pacific Standard Time (PST)',
    ],
  },
  {
    value: 'Europe',
    items: ['Greenwich Mean Time (GMT)', 'Central European Time (CET)'],
  },
]

const teamMembers = [
  { id: 'jane', name: 'Jane Cooper', email: 'jane.cooper@backlit.com' },
  { id: 'john', name: 'John Smith', email: 'john.smith@backlit.com' },
  { id: 'esther', name: 'Esther Howard', email: 'esther.howard@backlit.com' },
  { id: 'robert', name: 'Robert Fox', email: 'robert.fox@backlit.com' },
  { id: 'cameron', name: 'Cameron Williamson', email: 'cameron.w@backlit.com' },
  { id: 'courtney', name: 'Courtney Henry', email: 'courtney.h@backlit.com' },
  { id: 'darlene', name: 'Darlene Robertson', email: 'darlene.r@backlit.com' },
  { id: 'ralph', name: 'Ralph Edwards', email: 'ralph.edwards@backlit.com' },
  { id: 'bessie', name: 'Bessie Cooper', email: 'bessie.cooper@backlit.com' },
  { id: 'jerome', name: 'Jerome Bell', email: 'jerome.bell@backlit.com' },
  { id: 'kathryn', name: 'Kathryn Murphy', email: 'kathryn.m@backlit.com' },
  { id: 'marvin', name: 'Marvin McKinney', email: 'marvin.m@backlit.com' },
]

type TeamMember = (typeof teamMembers)[number]

function toTeamMember(member: unknown) {
  return member as TeamMember
}

function MemberOption({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-medium">{name}</span>
      <span className="text-xs text-muted-foreground">{email}</span>
    </div>
  )
}

const meta = {
  title: 'UI/Combobox',
  component: Combobox,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    onValueChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Combobox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => (
    <Combobox items={frameworks} {...args}>
      <ComboboxInput placeholder="Select a framework" className="w-full" />
      <ComboboxContent>
        <ComboboxEmpty>No items found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
}

/**
 * `ComboboxStatus` says what a list is doing while it is filled from
 * somewhere else, such as a search that answers from a server. A screen
 * reader announces a change to it politely. Give it the words of the state:
 * `Searching…` while the answer is on its way, and a line such as `Options
 * could not be loaded.` when it fails.
 *
 * Keep the element on the page. It must stay in the DOM to be announced, so
 * change the words inside it rather than drawing it on a condition. With no
 * words it takes no room.
 *
 * `ComboboxEmpty` answers a different state: a list that has finished and
 * holds nothing.
 */
export const WithStatus: Story = {
  render: (args) => (
    <Combobox items={frameworks} {...args}>
      <ComboboxInput placeholder="Select a framework" className="w-full" />
      <ComboboxContent>
        <ComboboxStatus>Searching…</ComboboxStatus>
        <ComboboxEmpty>No items found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
}

export const WithClear: Story = {
  render: (args) => (
    <Combobox items={frameworks} defaultValue="Next.js" {...args}>
      <ComboboxInput placeholder="Select a framework" className="w-full" showClear />
      <ComboboxContent>
        <ComboboxEmpty>No items found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
}

export const Disabled: Story = {
  render: (args) => (
    <Combobox items={frameworks} disabled defaultValue="Next.js" {...args}>
      <ComboboxInput placeholder="Select a framework" className="w-full" />
      <ComboboxContent>
        <ComboboxEmpty>No items found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
}

export const DisabledItems: Story = {
  render: (args) => (
    <Combobox items={frameworks} {...args}>
      <ComboboxInput placeholder="Select a framework" className="w-full" />
      <ComboboxContent>
        <ComboboxEmpty>No items found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item} disabled={item === 'Nuxt.js' || item === 'Remix'}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
}

export const WithGroups: Story = {
  render: (args) => (
    <Combobox items={timezones} {...args}>
      <ComboboxInput placeholder="Select a timezone" className="w-full" />
      <ComboboxContent>
        <ComboboxEmpty>No timezones found.</ComboboxEmpty>
        <ComboboxList>
          {(group: (typeof timezones)[number]) => (
            <ComboboxGroup key={group.value} items={group.items}>
              <ComboboxLabel>{group.value}</ComboboxLabel>
              <ComboboxCollection>
                {(item: string) => (
                  <ComboboxItem key={item} value={item}>
                    {item}
                  </ComboboxItem>
                )}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
}

export const CustomItems: Story = {
  render: (args) => (
    <Combobox
      items={teamMembers}
      itemToStringLabel={(member) => toTeamMember(member).name}
      {...args}
    >
      <ComboboxInput placeholder="Select a team member" className="w-full" />
      <ComboboxContent>
        <ComboboxEmpty>No members found.</ComboboxEmpty>
        <ComboboxList>
          {(member: TeamMember) => (
            <ComboboxItem key={member.id} value={member}>
              <MemberOption name={member.name} email={member.email} />
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
}

export const Multiple: Story = {
  render: (args) => {
    const anchor = useComboboxAnchor()

    return (
      <Combobox items={frameworks} multiple defaultValue={['Next.js']} {...args}>
        <ComboboxChips ref={anchor} className="w-full">
          <ComboboxValue>
            {(values: string[]) => (
              <>
                {values.map((value) => (
                  <ComboboxChip key={value}>{value}</ComboboxChip>
                ))}
                <ComboboxChipsInput placeholder="Select frameworks..." />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>No items found.</ComboboxEmpty>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    )
  },
}

export const Invalid: Story = {
  render: (args) => (
    <Combobox items={frameworks} {...args}>
      <ComboboxInput placeholder="Select a framework" className="w-full" aria-invalid />
      <ComboboxContent>
        <ComboboxEmpty>No items found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
}
