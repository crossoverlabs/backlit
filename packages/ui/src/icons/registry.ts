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
  ActivityIcon,
  BanknoteIcon,
  CalendarIcon,
  ChartColumnIcon,
  ClockIcon,
  CreditCardIcon,
  LayoutGridIcon,
  LinkIcon,
  PackageIcon,
  PercentIcon,
  SettingsIcon,
  ShoppingCartIcon,
  TagIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  UsersIcon,
  UsersRoundIcon,
  VideoIcon,
  WaypointsIcon,
  ZapIcon,
} from 'lucide-react'

import type { IconRegistry } from '../types.ts'

export const defaultIcons: IconRegistry = {
  'activity': ActivityIcon,
  'apps': LayoutGridIcon,
  'availability': ClockIcon,
  'bookings': CalendarIcon,
  'categories': TagIcon,
  'conversion': PercentIcon,
  'customers': UsersIcon,
  'insights': ChartColumnIcon,
  'payments': CreditCardIcon,
  'revenue': BanknoteIcon,
  'meeting-types': LinkIcon,
  'meetings': VideoIcon,
  'orders': ShoppingCartIcon,
  'products': PackageIcon,
  'routing': WaypointsIcon,
  'settings': SettingsIcon,
  'teams': UsersRoundIcon,
  'trending-down': TrendingDownIcon,
  'trending-up': TrendingUpIcon,
  'users': UsersIcon,
  'workflows': ZapIcon,
}
