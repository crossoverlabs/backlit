import type { Meta, StoryObj } from '@storybook/react-vite'

import { Avatar, AvatarFallback } from '../components/ui/avatar.tsx'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../components/ui/breadcrumb.tsx'
import {
  ShellHeader,
  ShellHeaderActions,
  ShellHeaderBrand,
  ShellHeaderSearch,
} from '../components/ui/shell_header.tsx'
import { SidebarProvider, SidebarTrigger } from '../components/ui/sidebar.tsx'

function BrandMark() {
  return (
    <span className="flex size-6 items-center justify-center rounded-md bg-white text-xs font-bold text-black">
      A
    </span>
  )
}

const meta = {
  title: 'UI/Shell Header',
  component: ShellHeader,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof ShellHeader>

export default meta
type Story = StoryObj<typeof meta>

/**
 * The bar alone. The sidebar trigger needs a sidebar provider, so the story
 * puts one around the bar. The `AppShell` stories show the bar in the frame,
 * above the sidebar and the page.
 */
export const Default: Story = {
  render: () => (
    <SidebarProvider className="min-h-0">
      <ShellHeader>
        <SidebarTrigger />
        <ShellHeaderBrand>
          <BrandMark />
          Acme Ops
        </ShellHeaderBrand>
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            <BreadcrumbItem>
              <BreadcrumbLink href="#">Sales</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Customers</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <ShellHeaderActions>
          <ShellHeaderSearch shortcut="⌘K" />
          <Avatar>
            <AvatarFallback>JR</AvatarFallback>
          </Avatar>
        </ShellHeaderActions>
      </ShellHeader>
    </SidebarProvider>
  ),
}
