import type { Meta, StoryObj } from "@storybook/react-vite"
import type { ReactNode } from "react"
import { InfoIcon } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

function FieldLabelWithInfo({
  htmlFor,
  children,
  info,
}: {
  htmlFor: string
  children: ReactNode
  info: string
}) {
  const label =
    typeof children === "string" ? children : "this field"

  return (
    <FieldLabel htmlFor={htmlFor} className="items-center gap-0.5">
      {children}
      <Popover>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="-my-0.5 size-4 shrink-0 text-muted-foreground"
              aria-label={`More info about ${label}`}
            />
          }
        >
          <InfoIcon className="size-3" />
        </PopoverTrigger>
        <PopoverContent className="w-64" align="start" side="top">
          <PopoverTitle>
            {info}
          </PopoverTitle>
        </PopoverContent>
      </Popover>
    </FieldLabel>
  )
}

const meta = {
  title: "UI/Form",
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
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const PaymentMethod: Story = {
  render: () => (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Payment Method</CardTitle>
        <CardDescription>
          All transactions are secure and encrypted.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="payment-name">Name on Card</FieldLabel>
            <Input id="payment-name" placeholder="Jane Cooper" autoComplete="cc-name" />
          </Field>
          <Field>
            <FieldLabelWithInfo htmlFor="payment-number" info="Enter all 16 digits with no spaces.">
              Card Number
            </FieldLabelWithInfo>
            <Input
              id="payment-number"
              placeholder="1234 5678 9012 3456"
              autoComplete="cc-number"
            />
            <FieldDescription>Enter your 16-digit card number.</FieldDescription>
          </Field>
          <div className="grid min-w-0 grid-cols-3 gap-4">
            <Field>
              <FieldLabel htmlFor="payment-month">Month</FieldLabel>
              <Select defaultValue="01">
                <SelectTrigger id="payment-month" className="w-full">
                  <SelectValue placeholder="MM" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="01">01</SelectItem>
                  <SelectItem value="02">02</SelectItem>
                  <SelectItem value="03">03</SelectItem>
                  <SelectItem value="04">04</SelectItem>
                  <SelectItem value="05">05</SelectItem>
                  <SelectItem value="06">06</SelectItem>
                  <SelectItem value="07">07</SelectItem>
                  <SelectItem value="08">08</SelectItem>
                  <SelectItem value="09">09</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="11">11</SelectItem>
                  <SelectItem value="12">12</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="payment-year">Year</FieldLabel>
              <Select defaultValue="2026">
                <SelectTrigger id="payment-year" className="w-full">
                  <SelectValue placeholder="YYYY" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2026">2026</SelectItem>
                  <SelectItem value="2027">2027</SelectItem>
                  <SelectItem value="2028">2028</SelectItem>
                  <SelectItem value="2029">2029</SelectItem>
                  <SelectItem value="2030">2030</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabelWithInfo
                htmlFor="payment-cvv"
                info="3-digit security code on the back of your card."
              >
                CVV
              </FieldLabelWithInfo>
              <Input id="payment-cvv" placeholder="123" autoComplete="cc-csc" />
            </Field>
          </div>
        </FieldGroup>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button>Continue</Button>
      </CardFooter>
    </Card>
  ),
}

export const UserDetails: Story = {
  render: () => (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>User Details</CardTitle>
        <CardDescription>
          Update your profile information and contact details.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <div className="grid min-w-0 grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="user-first-name">First name</FieldLabel>
              <Input id="user-first-name" placeholder="Jane" autoComplete="given-name" />
            </Field>
            <Field>
              <FieldLabel htmlFor="user-last-name">Last name</FieldLabel>
              <Input id="user-last-name" placeholder="Cooper" autoComplete="family-name" />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="user-email">Email</FieldLabel>
            <Input
              id="user-email"
              type="email"
              placeholder="jane.cooper@backlit.com"
              autoComplete="email"
            />
            <FieldDescription>
              We&apos;ll use this email for account notifications.
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabelWithInfo
              htmlFor="user-phone"
              info="Include country code for international numbers."
            >
              Phone
            </FieldLabelWithInfo>
            <Input
              id="user-phone"
              type="tel"
              placeholder="+1 (555) 000-0000"
              autoComplete="tel"
            />
          </Field>
          <Field>
            <FieldLabelWithInfo htmlFor="user-bio" info="Shown on your public profile.">
              Bio
            </FieldLabelWithInfo>
            <Textarea
              id="user-bio"
              placeholder="Tell us a little about yourself..."
              rows={3}
            />
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button>Save changes</Button>
      </CardFooter>
    </Card>
  ),
}

export const AddressInformation: Story = {
  render: () => (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Address Information</CardTitle>
        <CardDescription>
          Enter your delivery address in India. PIN code is required for shipping.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldSet>
          <FieldGroup>
            <div className="grid min-w-0 grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="address-flat">Flat / House No.</FieldLabel>
                <Input
                  id="address-flat"
                  placeholder="Flat 402"
                  autoComplete="address-line2"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="address-building">Building / Society</FieldLabel>
                <Input
                  id="address-building"
                  placeholder="Sunrise Apartments"
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="address-street">Street / Area / Locality</FieldLabel>
              <Input
                id="address-street"
                placeholder="MG Road, Indiranagar"
                autoComplete="street-address"
              />
            </Field>
            <Field>
              <FieldLabelWithInfo
                htmlFor="address-landmark"
                info="A nearby shop, landmark, or metro station helps couriers find you faster."
              >
                Landmark
              </FieldLabelWithInfo>
              <Input
                id="address-landmark"
                placeholder="Near Indiranagar Metro Station"
              />
            </Field>
            <div className="grid min-w-0 grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="address-city">City</FieldLabel>
                <Input
                  id="address-city"
                  placeholder="Bengaluru"
                  autoComplete="address-level2"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="address-district">District</FieldLabel>
                <Input id="address-district" placeholder="Bengaluru Urban" />
              </Field>
            </div>
            <div className="grid min-w-0 grid-cols-3 gap-4">
              <Field className="col-span-2">
                <FieldLabel htmlFor="address-state">State</FieldLabel>
                <Select defaultValue="ka">
                  <SelectTrigger id="address-state" className="w-full">
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="an">Andaman and Nicobar Islands</SelectItem>
                    <SelectItem value="ap">Andhra Pradesh</SelectItem>
                    <SelectItem value="dl">Delhi</SelectItem>
                    <SelectItem value="gj">Gujarat</SelectItem>
                    <SelectItem value="ka">Karnataka</SelectItem>
                    <SelectItem value="kl">Kerala</SelectItem>
                    <SelectItem value="mh">Maharashtra</SelectItem>
                    <SelectItem value="rj">Rajasthan</SelectItem>
                    <SelectItem value="tn">Tamil Nadu</SelectItem>
                    <SelectItem value="ts">Telangana</SelectItem>
                    <SelectItem value="up">Uttar Pradesh</SelectItem>
                    <SelectItem value="wb">West Bengal</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabelWithInfo
                  htmlFor="address-pin"
                  info="6-digit Indian Postal Index Number (PIN) for your area."
                >
                  PIN Code
                </FieldLabelWithInfo>
                <Input
                  id="address-pin"
                  placeholder="560038"
                  autoComplete="postal-code"
                  inputMode="numeric"
                  maxLength={6}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="address-country">Country</FieldLabel>
              <Select defaultValue="in">
                <SelectTrigger id="address-country" className="w-full">
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">India</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
        </FieldSet>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button>Save address</Button>
      </CardFooter>
    </Card>
  ),
}

export const Settings: Story = {
  render: () => (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Settings</CardTitle>
        <CardDescription>
          Manage your notification and privacy preferences.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldSet>
          <FieldLegend variant="label">Notifications</FieldLegend>
          <FieldDescription>
            Choose how you want to be notified about account activity.
          </FieldDescription>
          <FieldGroup>
            <Field orientation="horizontal">
              <Checkbox id="settings-email" defaultChecked />
              <FieldContent>
                <FieldLabel htmlFor="settings-email">Email notifications</FieldLabel>
                <FieldDescription>
                  Receive updates about your account via email.
                </FieldDescription>
              </FieldContent>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="settings-push" defaultChecked />
              <FieldContent>
                <FieldLabel htmlFor="settings-push">Push notifications</FieldLabel>
                <FieldDescription>
                  Get push alerts on your devices for important events.
                </FieldDescription>
              </FieldContent>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="settings-marketing" />
              <FieldContent>
                <FieldLabelWithInfo
                  htmlFor="settings-marketing"
                  info="Product news and promotional offers. Unsubscribe anytime."
                >
                  Marketing emails
                </FieldLabelWithInfo>
                <FieldDescription>
                  Receive emails about new products, features, and promotions.
                </FieldDescription>
              </FieldContent>
            </Field>
          </FieldGroup>
        
          <FieldGroup>
            <Field orientation="horizontal">
              <Checkbox id="settings-profile" defaultChecked />
              <FieldContent>
                <FieldLabel htmlFor="settings-profile">Public profile</FieldLabel>
                <FieldDescription>
                  Allow others to view your profile information.
                </FieldDescription>
              </FieldContent>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="settings-analytics" />
              <FieldContent>
                <FieldLabelWithInfo
                  htmlFor="settings-analytics"
                  info="Anonymous data to help improve the product."
                >
                  Usage analytics
                </FieldLabelWithInfo>
                <FieldDescription>
                  Help us improve by sharing anonymous usage data.
                </FieldDescription>
              </FieldContent>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="settings-security" defaultChecked />
              <FieldContent>
                <FieldLabel htmlFor="settings-security">Security alerts</FieldLabel>
                <FieldDescription>
                  Get notified about suspicious login attempts.
                </FieldDescription>
              </FieldContent>
            </Field>
          </FieldGroup>
        </FieldSet>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Reset</Button>
        <Button>Save preferences</Button>
      </CardFooter>
    </Card>
  ),
}

export const CheckoutForm: Story = {
  parameters: {
    layout: "padded",
  },
  decorators: [
    (Story) => (
      <div className="mx-auto w-full max-w-2xl">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <form className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Payment Method</CardTitle>
          <CardDescription>
            All transactions are secure and encrypted.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="checkout-name">Name on Card</FieldLabel>
              <Input id="checkout-name" placeholder="Jane Cooper" />
            </Field>
            <Field data-invalid={true}>
              <FieldLabelWithInfo htmlFor="checkout-number" info="Enter all 16 digits with no spaces.">
                Card Number
              </FieldLabelWithInfo>
              <Input
                id="checkout-number"
                defaultValue="1234 5678"
                placeholder="1234 5678 9012 3456"
                aria-invalid
              />
              <FieldError>Enter a valid 16-digit card number.</FieldError>
            </Field>
            <div className="grid grid-cols-3 gap-4">
              <Field>
                <FieldLabel htmlFor="checkout-month">Month</FieldLabel>
                <Select defaultValue="01">
                  <SelectTrigger id="checkout-month" className="w-full">
                    <SelectValue placeholder="MM" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="01">01</SelectItem>
                    <SelectItem value="06">06</SelectItem>
                    <SelectItem value="12">12</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="checkout-year">Year</FieldLabel>
                <Select defaultValue="2026">
                  <SelectTrigger id="checkout-year" className="w-full">
                    <SelectValue placeholder="YYYY" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2026">2026</SelectItem>
                    <SelectItem value="2027">2027</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field data-invalid={true}>
                <FieldLabelWithInfo
                  htmlFor="checkout-cvv"
                  info="3-digit security code on the back of your card."
                >
                  CVV
                </FieldLabelWithInfo>
                <Input id="checkout-cvv" defaultValue="12" placeholder="123" aria-invalid />
                <FieldError>CVV must be 3 digits.</FieldError>
              </Field>
            </div>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>User Details</CardTitle>
          <CardDescription>Contact information for your order.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="checkout-first-name">First name</FieldLabel>
                <Input id="checkout-first-name" placeholder="Jane" />
              </Field>
              <Field>
                <FieldLabel htmlFor="checkout-last-name">Last name</FieldLabel>
                <Input id="checkout-last-name" placeholder="Cooper" />
              </Field>
            </div>
            <Field data-invalid={true}>
              <FieldLabel htmlFor="checkout-email">Email</FieldLabel>
              <Input
                id="checkout-email"
                type="email"
                defaultValue="jane@"
                placeholder="jane@example.com"
                aria-invalid
              />
              <FieldError>Please enter a valid email address.</FieldError>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Address Information</CardTitle>
          <CardDescription>Enter your Indian delivery address with PIN code.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <div className="grid min-w-0 grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="checkout-flat">Flat / House No.</FieldLabel>
                <Input id="checkout-flat" placeholder="Flat 402" />
              </Field>
              <Field>
                <FieldLabel htmlFor="checkout-building">Building / Society</FieldLabel>
                <Input id="checkout-building" placeholder="Sunrise Apartments" />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="checkout-street">Street / Area / Locality</FieldLabel>
              <Input id="checkout-street" placeholder="MG Road, Indiranagar" />
            </Field>
            <div className="grid min-w-0 grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="checkout-city">City</FieldLabel>
                <Input id="checkout-city" placeholder="Bengaluru" />
              </Field>
              <Field>
                <FieldLabel htmlFor="checkout-district">District</FieldLabel>
                <Input id="checkout-district" placeholder="Bengaluru Urban" />
              </Field>
            </div>
            <div className="grid min-w-0 grid-cols-3 gap-4">
              <Field className="col-span-2">
                <FieldLabel htmlFor="checkout-state">State</FieldLabel>
                <Select defaultValue="ka">
                  <SelectTrigger id="checkout-state" className="w-full">
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dl">Delhi</SelectItem>
                    <SelectItem value="ka">Karnataka</SelectItem>
                    <SelectItem value="mh">Maharashtra</SelectItem>
                    <SelectItem value="tn">Tamil Nadu</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field data-invalid={true}>
                <FieldLabelWithInfo
                  htmlFor="checkout-pin"
                  info="6-digit Indian Postal Index Number (PIN) for your area."
                >
                  PIN Code
                </FieldLabelWithInfo>
                <Input
                  id="checkout-pin"
                  defaultValue="5600"
                  placeholder="560038"
                  inputMode="numeric"
                  maxLength={6}
                  aria-invalid
                />
                <FieldError>PIN code must be 6 digits.</FieldError>
              </Field>
            </div>
            <Field orientation="horizontal">
              <Checkbox id="checkout-billing-same" defaultChecked />
              <FieldLabelWithInfo
                htmlFor="checkout-billing-same"
                info="Use your shipping address for billing when checked."
              >
                Billing address same as shipping
              </FieldLabelWithInfo>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <CardDescription>Optional preferences for this order.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field orientation="horizontal">
              <Checkbox id="checkout-gift" />
              <FieldContent>
                <FieldLabelWithInfo htmlFor="checkout-gift" info="Include a personalized gift message.">
                  Send as gift
                </FieldLabelWithInfo>
                <FieldDescription>Include a gift message with your order.</FieldDescription>
              </FieldContent>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="checkout-updates" defaultChecked />
              <FieldContent>
                <FieldLabel htmlFor="checkout-updates">Order updates</FieldLabel>
                <FieldDescription>Receive SMS updates about delivery status.</FieldDescription>
              </FieldContent>
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="outline" type="button">
            Cancel
          </Button>
          <Button type="submit">Submit order</Button>
        </CardFooter>
      </Card>
    </form>
  ),
}
