import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  CaretDownIcon,
  ChartBarIcon,
  CreditCardIcon,
  EnvelopeIcon,
  FolderIcon,
  GearIcon,
  HouseIcon,
  MapPinIcon,
  PhoneIcon,
  SignOutIcon,
  UserIcon,
  UsersIcon,
} from "@phosphor-icons/react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { Textarea } from "@/components/ui/textarea"

function SidebarBrandRow() {
  const { state, isMobile } = useSidebar()
  const showTrigger = state === "expanded" && !isMobile

  return (
    <div className="flex items-center gap-1">
      <SidebarMenu className="min-w-0 flex-1">
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  size="lg"
                  className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                />
              }
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <ChartBarIcon />
              </div>
              <div className="flex min-w-0 items-center gap-1 text-sm">
                <span className="truncate font-medium text-foreground">
                  Backlit
                </span>
                <CaretDownIcon className="size-3.5 shrink-0 opacity-70" />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="min-w-40 rounded-lg"
              align="start"
              side="bottom"
              sideOffset={4}
            >
              <DropdownMenuGroup>
                <DropdownMenuItem>
                  <UserIcon data-icon="inline-start" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">
                  <SignOutIcon data-icon="inline-start" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
      {showTrigger && <SidebarTrigger className="shrink-0" />}
    </div>
  )
}

function ProfileHeader() {
  const { state, isMobile } = useSidebar()
  const showTrigger = state === "collapsed" || isMobile

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b px-6">
      {showTrigger && <SidebarTrigger className="-ml-1" />}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem className="hidden md:block">
            <BreadcrumbLink href="#">Settings</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>/</BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>Profile</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  )
}

function ProfileDetailsCard() {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Profile details</CardTitle>
        <CardDescription>
          This information appears on your workspace profile.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage
              src="https://picsum.photos/seed/jane-cooper/96/96"
              alt="Jane Cooper"
            />
            <AvatarFallback>JC</AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                Change photo
              </Button>
              <Button variant="ghost" size="sm">
                Remove
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              PNG or JPG, up to 2 MB.
            </p>
          </div>
        </div>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="profile-name">Name</FieldLabel>
            <Input
              id="profile-name"
              defaultValue="Jane Cooper"
              autoComplete="name"
            />
          </Field>
          <div className="flex gap-4">
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="profile-email">Email</FieldLabel>
              <InputGroup>
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <EnvelopeIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="profile-email"
                  type="email"
                  defaultValue="jane.cooper@backlit.com"
                  autoComplete="email"
                />
              </InputGroup>
            </Field>
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="profile-phone">Phone</FieldLabel>
              <InputGroup>
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <PhoneIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="profile-phone"
                  type="tel"
                  defaultValue="+1 415 555 0134"
                  autoComplete="tel"
                />
              </InputGroup>
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="profile-bio">Bio</FieldLabel>
            <Textarea
              id="profile-bio"
              rows={4}
              defaultValue="Product designer working on dashboards and design systems."
            />
            <FieldDescription>
              Write a short introduction, up to 280 characters.
            </FieldDescription>
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button type="submit">Save changes</Button>
      </CardFooter>
    </Card>
  )
}

function PaymentCardDetailsCard() {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Card details</CardTitle>
        <CardDescription>
          We charge this card for your monthly plan.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="card-number">Card number</FieldLabel>
            <InputGroup>
              <InputGroupAddon align="inline-start">
                <InputGroupText>
                  <CreditCardIcon />
                </InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                id="card-number"
                inputMode="numeric"
                placeholder="4242 4242 4242 4242"
                autoComplete="cc-number"
              />
            </InputGroup>
          </Field>
          <Field>
            <FieldLabel htmlFor="card-name">Name on card</FieldLabel>
            <Input
              id="card-name"
              defaultValue="Jane Cooper"
              autoComplete="cc-name"
            />
          </Field>
          <div className="flex gap-4">
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="card-expiry">Expiry date</FieldLabel>
              <Input
                id="card-expiry"
                placeholder="MM / YY"
                autoComplete="cc-exp"
              />
            </Field>
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="card-cvc">CVC</FieldLabel>
              <Input
                id="card-cvc"
                inputMode="numeric"
                placeholder="123"
                autoComplete="cc-csc"
              />
              <FieldDescription>
                The 3 digits on the back of the card.
              </FieldDescription>
            </Field>
          </div>
        </FieldGroup>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button type="submit">Save card</Button>
      </CardFooter>
    </Card>
  )
}

function AddressDetailsCard() {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Address details</CardTitle>
        <CardDescription>We use this address on your invoices.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="address-street">Street address</FieldLabel>
            <InputGroup>
              <InputGroupAddon align="inline-start">
                <InputGroupText>
                  <MapPinIcon />
                </InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                id="address-street"
                defaultValue="2100 Market Street, Suite 400"
                autoComplete="street-address"
              />
            </InputGroup>
          </Field>
          <div className="flex gap-4">
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="address-city">City</FieldLabel>
              <Input
                id="address-city"
                defaultValue="San Francisco"
                autoComplete="address-level2"
              />
            </Field>
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="address-state">State</FieldLabel>
              <Input
                id="address-state"
                defaultValue="California"
                autoComplete="address-level1"
              />
            </Field>
          </div>
          <div className="flex gap-4">
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="address-postal">Postal code</FieldLabel>
              <Input
                id="address-postal"
                defaultValue="94114"
                autoComplete="postal-code"
              />
            </Field>
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="address-country">Country</FieldLabel>
              <Select defaultValue="us">
                <SelectTrigger id="address-country" className="w-full">
                  <SelectValue placeholder="Select a country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="us">United States</SelectItem>
                    <SelectItem value="ca">Canada</SelectItem>
                    <SelectItem value="gb">United Kingdom</SelectItem>
                    <SelectItem value="in">India</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>
        </FieldGroup>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button type="submit">Save address</Button>
      </CardFooter>
    </Card>
  )
}

function ProfileLayout() {
  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarBrandRow />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Application</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton href="#" tooltip="Home">
                    <HouseIcon />
                    <span>Home</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="#" tooltip="Projects">
                    <FolderIcon />
                    <span>Projects</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="#" tooltip="Team">
                    <UsersIcon />
                    <span>Team</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Settings</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive href="#" tooltip="Profile">
                    <UserIcon />
                    <span>Profile</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="#" tooltip="Billing">
                    <CreditCardIcon />
                    <span>Billing</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="#" tooltip="Preferences">
                    <GearIcon />
                    <span>Preferences</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <ProfileHeader />
        <main className="flex flex-1 flex-col gap-6 p-6">
          <div className="flex w-full flex-col gap-6">
            <ProfileDetailsCard />
            <PaymentCardDetailsCard />
            <AddressDetailsCard />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

const meta = {
  title: "Layout/Profile",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => <ProfileLayout />,
}
