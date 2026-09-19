/*
 * The icons of this application, from Heroicons.
 *
 * The set answers every name the design system and the renderer ask for, so
 * it replaces the default Phosphor set. The interface uses the outline icons.
 * The navigation names use the filled icons of 20 px, because the sidebar
 * draws its icons filled.
 */

import {
  ArrowDownIcon,
  ArrowPathIcon,
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  ArrowUpIcon,
  Bars3Icon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
  ComputerDesktopIcon,
  EllipsisHorizontalIcon,
  ExclamationTriangleIcon,
  FunnelIcon,
  InformationCircleIcon,
  LockClosedIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  PlusIcon,
  StarIcon,
  SunIcon,
  SwatchIcon,
  TrashIcon,
  XCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import {
  ChartBarIcon,
  EnvelopeIcon,
  EnvelopeOpenIcon,
  NewspaperIcon,
  PaperAirplaneIcon,
  StarIcon as StarFilledIcon,
  UserGroupIcon,
  UsersIcon,
} from '@heroicons/react/20/solid'
import type { IconRegistry } from '@backlit/ui/types'

export const icons: IconRegistry = {
  // The names of the design system and the renderer.
  'add': PlusIcon,
  'back': ChevronLeftIcon,
  'calendar': CalendarIcon,
  'caret-down': ChevronDownIcon,
  'caret-left': ChevronLeftIcon,
  'caret-right': ChevronRightIcon,
  'caret-up': ChevronUpIcon,
  'check': CheckIcon,
  'close': XMarkIcon,
  'error': XCircleIcon,
  'filter': FunnelIcon,
  'info': InformationCircleIcon,
  'locked': LockClosedIcon,
  'missing': MagnifyingGlassIcon,
  'more': EllipsisHorizontalIcon,
  'remove': TrashIcon,
  'search': MagnifyingGlassIcon,
  'sidebar': Bars3Icon,
  'sort': ChevronUpDownIcon,
  'sort-ascending': ArrowUpIcon,
  'sort-descending': ArrowDownIcon,
  'spinner': ArrowPathIcon,
  'star': StarIcon,
  'star-filled': StarFilledIcon,
  'success': CheckCircleIcon,
  'theme': SwatchIcon,
  'theme-dark': MoonIcon,
  'theme-light': SunIcon,
  'theme-system': ComputerDesktopIcon,
  'trending-down': ArrowTrendingDownIcon,
  'trending-up': ArrowTrendingUpIcon,
  'warning': ExclamationTriangleIcon,

  // The names of this application's navigation.
  'chart-line': ChartBarIcon,
  'envelope-open': EnvelopeOpenIcon,
  'envelope-simple': EnvelopeIcon,
  'newspaper': NewspaperIcon,
  'paper-plane': PaperAirplaneIcon,
  'users': UsersIcon,
  'users-three': UserGroupIcon,
}
