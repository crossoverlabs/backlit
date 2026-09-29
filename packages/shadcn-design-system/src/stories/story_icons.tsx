/**
 * The icons the stories draw, from Hugeicons.
 *
 * Each export keeps the name the stories used with the earlier family, so a
 * story changes only the line that imports it. Each icon uses the stroke width
 * of the design system and takes the props of an `svg`, for example
 * `data-icon` for a button.
 */
import * as React from 'react'
import { HugeiconsIcon, type HugeiconsIconProps, type IconSvgElement } from '@hugeicons/react'
import {
  Alert02Icon,
  AlertCircleIcon,
  ArrowDown01Icon,
  BarChartIcon,
  Calendar03Icon,
  Call02Icon,
  CancelCircleIcon,
  ChartLineData01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  CloudUploadIcon,
  ComputerIcon,
  Copy01Icon,
  CreditCardIcon as HugeCreditCardIcon,
  Delete02Icon,
  DeliveryTruck01Icon,
  DollarCircleIcon,
  FilterHorizontalIcon,
  Folder01Icon,
  Home01Icon,
  InformationCircleIcon,
  LeftToRightListBulletIcon,
  LockIcon as HugeLockIcon,
  Location01Icon,
  Logout01Icon,
  Mail01Icon,
  Moon02Icon,
  MoreVerticalIcon,
  Notification03Icon,
  PaintBoardIcon,
  PencilEdit02Icon,
  PieChartIcon,
  PlusSignIcon,
  RefreshIcon,
  Search01Icon,
  SecurityCheckIcon,
  Settings01Icon,
  Share08Icon,
  SourceCodeIcon,
  SparklesIcon,
  Sun03Icon,
  Tick02Icon,
  Upload01Icon,
  UserAdd01Icon,
  UserGroupIcon,
  UserIcon as HugeUserIcon,
  ViewIcon,
  ViewOffIcon,
} from '@hugeicons/core-free-icons'

type StoryIconProps = Omit<HugeiconsIconProps, 'icon'>

function createStoryIcon(icon: IconSvgElement): React.ComponentType<StoryIconProps> {
  function StoryIcon(props: StoryIconProps): React.ReactElement {
    return <HugeiconsIcon icon={icon} strokeWidth={2} {...props} />
  }

  return StoryIcon
}

export const ArrowClockwiseIcon = createStoryIcon(RefreshIcon)
export const BellIcon = createStoryIcon(Notification03Icon)
export const CalendarBlankIcon = createStoryIcon(Calendar03Icon)
export const CaretDownIcon = createStoryIcon(ArrowDown01Icon)
export const ChartBarIcon = createStoryIcon(BarChartIcon)
export const ChartLineIcon = createStoryIcon(ChartLineData01Icon)
export const ChartPieIcon = createStoryIcon(PieChartIcon)
export const CheckCircleIcon = createStoryIcon(CheckmarkCircle02Icon)
export const CheckIcon = createStoryIcon(Tick02Icon)
export const ClockIcon = createStoryIcon(Clock01Icon)
export const CloudArrowUpIcon = createStoryIcon(CloudUploadIcon)
export const CodeIcon = createStoryIcon(SourceCodeIcon)
export const CopyIcon = createStoryIcon(Copy01Icon)
export const CreditCardIcon = createStoryIcon(HugeCreditCardIcon)
export const CurrencyDollarIcon = createStoryIcon(DollarCircleIcon)
export const DotsThreeVerticalIcon = createStoryIcon(MoreVerticalIcon)
export const EnvelopeIcon = createStoryIcon(Mail01Icon)
export const EyeIcon = createStoryIcon(ViewIcon)
export const EyeSlashIcon = createStoryIcon(ViewOffIcon)
export const FolderIcon = createStoryIcon(Folder01Icon)
export const FunnelIcon = createStoryIcon(FilterHorizontalIcon)
export const GearIcon = createStoryIcon(Settings01Icon)
export const HouseIcon = createStoryIcon(Home01Icon)
export const InfoIcon = createStoryIcon(InformationCircleIcon)
export const ListBulletsIcon = createStoryIcon(LeftToRightListBulletIcon)
export const LockIcon = createStoryIcon(HugeLockIcon)
export const MagnifyingGlassIcon = createStoryIcon(Search01Icon)
export const MapPinIcon = createStoryIcon(Location01Icon)
export const MonitorIcon = createStoryIcon(ComputerIcon)
export const MoonIcon = createStoryIcon(Moon02Icon)
export const PaletteIcon = createStoryIcon(PaintBoardIcon)
export const PencilSimpleIcon = createStoryIcon(PencilEdit02Icon)
export const PhoneIcon = createStoryIcon(Call02Icon)
export const PlusIcon = createStoryIcon(PlusSignIcon)
export const ShareNetworkIcon = createStoryIcon(Share08Icon)
export const ShieldCheckIcon = createStoryIcon(SecurityCheckIcon)
export const SignOutIcon = createStoryIcon(Logout01Icon)
export const SparkleIcon = createStoryIcon(SparklesIcon)
export const SunIcon = createStoryIcon(Sun03Icon)
export const TrashIcon = createStoryIcon(Delete02Icon)
export const TruckIcon = createStoryIcon(DeliveryTruck01Icon)
export const UploadIcon = createStoryIcon(Upload01Icon)
export const UserIcon = createStoryIcon(HugeUserIcon)
export const UserPlusIcon = createStoryIcon(UserAdd01Icon)
export const UsersIcon = createStoryIcon(UserGroupIcon)
export const WarningCircleIcon = createStoryIcon(AlertCircleIcon)
export const WarningIcon = createStoryIcon(Alert02Icon)
export const XCircleIcon = createStoryIcon(CancelCircleIcon)
