/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * The icons a navigation entry can name, mapped to their lucide components. An
 * application's own icons are layered on top of these, so the server names an
 * icon with a string that stays the same while the frontend decides what it
 * looks like. A name that is not in the map draws no icon.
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
  TruckIcon,
  UsersIcon,
  UsersRoundIcon,
  VideoIcon,
  WaypointsIcon,
  ZapIcon,
} from 'lucide-react'

import type { IconRegistry } from '../types.ts'

/** Every icon name a navigation entry can use, mapped to the component that draws it. */
export const builtinIcons: IconRegistry = {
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
  'shipping': TruckIcon,
  'teams': UsersRoundIcon,
  'trending-down': TrendingDownIcon,
  'trending-up': TrendingUpIcon,
  'users': UsersIcon,
  'workflows': ZapIcon,
}
