import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  createIcon,
  Icon,
  type IconComponent,
  type IconName,
  type IconNames,
  type IconProps,
  type IconRegistry,
} from '../../src/main.ts'
import '../helpers/app_icons.ts'

test('gives an icon the props that Backlit passes', () => {
  expectTypeOf<IconProps>().toEqualTypeOf<{
    'className'?: string | undefined
    'style'?: React.CSSProperties | undefined
    'aria-hidden'?: boolean | 'true' | 'false' | undefined
    'data-slot'?: string | undefined
  }>()
  expectTypeOf<IconComponent>().toEqualTypeOf<React.ComponentType<IconProps>>()
  expectTypeOf<IconRegistry>().toEqualTypeOf<{ [Name in IconName]?: IconComponent }>()
})

test('names each built-in icon and each icon that the app adds', () => {
  expectTypeOf<IconNames>().toEqualTypeOf<{
    'check': 'check'
    'chevron-up': 'chevron-up'
    'chevron-down': 'chevron-down'
    'warning': 'warning'
    'not-found': 'not-found'
    'offline': 'offline'
    'sidebar': 'sidebar'
    'logo': 'logo'
    'close': 'close'
  }>()
  expectTypeOf<IconName>().toEqualTypeOf<keyof IconNames>()
})

test('accepts a built-in name and a name that the app adds in the icons', () => {
  function LogoIcon(props: IconProps) {
    return <svg {...props} />
  }

  const icons: IconRegistry = { check: LogoIcon, logo: LogoIcon }
  expectTypeOf(icons).toEqualTypeOf<IconRegistry>()
})

test('refuses a name with a typo in the icons', () => {
  function CheckIcon(props: IconProps) {
    return <svg {...props} />
  }

  const icons: IconRegistry = {
    // @ts-expect-error IconNames declares no icon named "chek"
    chek: CheckIcon,
  }
  expectTypeOf(icons).toEqualTypeOf<IconRegistry>()
})

test('accepts an icon that the app writes with IconProps', () => {
  function CloseIcon(props: IconProps) {
    return <svg {...props} />
  }

  expectTypeOf(CloseIcon).toExtend<IconComponent>()
  const icons: IconRegistry = { close: CloseIcon }
  expectTypeOf(icons).toEqualTypeOf<IconRegistry>()
})

test('refuses an icon that needs a prop that Backlit does not pass', () => {
  function SizedIcon(props: IconProps & { size: number }) {
    return <svg width={props.size} {...props} />
  }

  expectTypeOf(SizedIcon).not.toExtend<IconComponent>()
  expectTypeOf({ close: SizedIcon }).not.toExtend<IconRegistry>()
})

test('creates an icon component from a Hugeicons icon', () => {
  const tick = createIcon([['path', { d: 'M5 12l5 5L20 7', stroke: 'currentColor' }]])

  expectTypeOf(tick).toEqualTypeOf<IconComponent>()
  expectTypeOf(createIcon).returns.toEqualTypeOf<IconComponent>()
  const icons: IconRegistry = { check: tick }
  expectTypeOf(icons).toEqualTypeOf<IconRegistry>()
})

test('refuses a value that is not a Hugeicons icon', () => {
  function CloseIcon(props: IconProps) {
    return <svg {...props} />
  }

  // @ts-expect-error createIcon takes the data of a Hugeicons icon, not a component
  expectTypeOf(createIcon).toBeCallableWith(CloseIcon)
  // @ts-expect-error createIcon takes the data of a Hugeicons icon, not the name of an icon
  expectTypeOf(createIcon).toBeCallableWith('close')
})

test('draws an icon by its name, with the props of an icon', () => {
  expectTypeOf<React.ComponentProps<typeof Icon>>().toEqualTypeOf<IconProps & { name: IconName }>()
  expectTypeOf(Icon).returns.toEqualTypeOf<React.ReactElement | null>()
})

test('draws a built-in icon and an icon that the app adds by name', () => {
  const builtin = <Icon name="check" className="size-4" aria-hidden />
  expectTypeOf(builtin).toEqualTypeOf<React.JSX.Element>()

  const added = <Icon name="logo" className="size-4" aria-hidden />
  expectTypeOf(added).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a name with a typo in Icon', () => {
  // @ts-expect-error IconNames declares no icon named "chek"
  const element = <Icon name="chek" />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses an icon with no name', () => {
  // @ts-expect-error Icon looks up the icon by its name in the registry
  const element = <Icon className="size-4" />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses an icon component in place of its name', () => {
  function LogoIcon(props: IconProps) {
    return <svg {...props} />
  }

  const element = (
    <Icon
      // @ts-expect-error Icon takes the name of an icon, not the icon component
      name={LogoIcon}
    />
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})
