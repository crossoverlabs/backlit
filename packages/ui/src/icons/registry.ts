/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * The built-in icon registry ([[0052]]): a map of navigation icon token to a
 * lucide component. It is the default a host's `icons` override is layered over,
 * so an app names an icon by a stable token and the client decides how it looks.
 * An unknown token resolves to nothing and renders no icon.
 */

import {
  CalendarIcon,
  ChartColumnIcon,
  ClockIcon,
  LayoutGridIcon,
  LinkIcon,
  PackageIcon,
  SettingsIcon,
  ShoppingCartIcon,
  TagIcon,
  UsersIcon,
  UsersRoundIcon,
  VideoIcon,
  WaypointsIcon,
  ZapIcon,
} from 'lucide-react'

import type { IconRegistry } from '../types.ts'

export const defaultIcons: IconRegistry = {
  'apps': LayoutGridIcon,
  'availability': ClockIcon,
  'bookings': CalendarIcon,
  'categories': TagIcon,
  'customers': UsersIcon,
  'insights': ChartColumnIcon,
  'meeting-types': LinkIcon,
  'meetings': VideoIcon,
  'orders': ShoppingCartIcon,
  'products': PackageIcon,
  'routing': WaypointsIcon,
  'settings': SettingsIcon,
  'teams': UsersRoundIcon,
  'users': UsersIcon,
  'workflows': ZapIcon,
}
