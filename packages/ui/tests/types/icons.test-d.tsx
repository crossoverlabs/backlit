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
import type {} from '../helpers/app_icons.ts'

test('exposes the props that Backlit passes to icons', () => {
  expectTypeOf<IconProps>().toEqualTypeOf<{
    'className'?: string | undefined
    'style'?: React.CSSProperties | undefined
    'aria-hidden'?: boolean | 'true' | 'false' | undefined
    'data-slot'?: string | undefined
  }>()
  expectTypeOf<IconComponent>().toEqualTypeOf<React.ComponentType<IconProps>>()
  expectTypeOf<IconRegistry>().toEqualTypeOf<{ [Name in IconName]?: IconComponent }>()
})

test('includes built-in and custom icon names', () => {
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

test('accepts built-in and custom names in the icon registry', () => {
  function LogoIcon(props: IconProps) {
    return <svg {...props} />
  }

  const icons: IconRegistry = { check: LogoIcon, logo: LogoIcon }
  expectTypeOf(icons).toEqualTypeOf<IconRegistry>()
})

test('rejects misspelled icon names in the registry', () => {
  function CheckIcon(props: IconProps) {
    return <svg {...props} />
  }

  const icons: IconRegistry = {
    // @ts-expect-error IconNames declares no icon named "chek"
    chek: CheckIcon,
  }
  expectTypeOf(icons).toEqualTypeOf<IconRegistry>()
})

test('accepts custom icons that use IconProps', () => {
  function CloseIcon(props: IconProps) {
    return <svg {...props} />
  }

  expectTypeOf(CloseIcon).toExtend<IconComponent>()
  const icons: IconRegistry = { close: CloseIcon }
  expectTypeOf(icons).toEqualTypeOf<IconRegistry>()
})

test('rejects an icon that requires an unsupported prop', () => {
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

test('rejects a value that is not a Hugeicons icon', () => {
  function CloseIcon(props: IconProps) {
    return <svg {...props} />
  }

  // @ts-expect-error createIcon takes the data of a Hugeicons icon, not a component
  expectTypeOf(createIcon).toBeCallableWith(CloseIcon)
  // @ts-expect-error createIcon takes the data of a Hugeicons icon, not the name of an icon
  expectTypeOf(createIcon).toBeCallableWith('close')
})

test('Icon accepts IconProps and a name and returns a React element or null', () => {
  expectTypeOf<React.ComponentProps<typeof Icon>>().toEqualTypeOf<IconProps & { name: IconName }>()
  expectTypeOf(Icon).returns.toEqualTypeOf<React.ReactElement | null>()
})

test('Icon accepts built-in and custom names', () => {
  const builtin = <Icon name="check" className="size-4" aria-hidden />
  expectTypeOf(builtin).toEqualTypeOf<React.JSX.Element>()

  const added = <Icon name="logo" className="size-4" aria-hidden />
  expectTypeOf(added).toEqualTypeOf<React.JSX.Element>()
})

test('rejects misspelled names in Icon', () => {
  // @ts-expect-error IconNames declares no icon named "chek"
  const element = <Icon name="chek" />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('requires an icon name', () => {
  // @ts-expect-error Icon looks up the icon by its name in the registry
  const element = <Icon className="size-4" />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects an icon component in place of its name', () => {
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
