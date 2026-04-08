// frontend/src/components/ui/Icon.jsx
import React from 'react';
import * as LucideIcons from 'lucide-react';

/**
 * Icon wrapper component for lucide-react icons
 * Provides consistent sizing and styling across the app
 * 
 * @param {string} name - Name of the Lucide icon (e.g., 'Home', 'Users', 'Settings')
 * @param {string} size - Size variant: 'xs' | 'sm' | 'md' | 'lg' | 'xl' or custom number
 * @param {string} className - Additional CSS classes
 * @param {string} color - Color for the icon (uses currentColor by default)
 * @param {number} strokeWidth - Stroke width (default: 2)
 */
const Icon = ({ 
  name, 
  size = 'md', 
  className = '', 
  color = 'currentColor',
  strokeWidth = 2,
  ...props 
}) => {
  // Map size variants to pixel values
  const sizeMap = {
    xs: 14,
    sm: 16,
    md: 20,
    lg: 24,
    xl: 32
  };

  // Get the actual size value
  const iconSize = typeof size === 'string' ? sizeMap[size] || sizeMap.md : size;

  // Get the icon component from lucide-react
  const IconComponent = LucideIcons[name];

  if (!IconComponent) {
    console.warn(`Icon "${name}" not found in lucide-react`);
    return null;
  }

  return (
    <IconComponent
      size={iconSize}
      color={color}
      strokeWidth={strokeWidth}
      className={`erp-icon erp-icon-${size} ${className}`.trim()}
      {...props}
    />
  );
};

// Commonly used icons exported as named components for convenience
export const IconHome = (props) => <Icon name="Home" {...props} />;
export const IconUsers = (props) => <Icon name="Users" {...props} />;
export const IconUser = (props) => <Icon name="User" {...props} />;
export const IconSettings = (props) => <Icon name="Settings" {...props} />;
export const IconPackage = (props) => <Icon name="Package" {...props} />;
export const IconFileText = (props) => <Icon name="FileText" {...props} />;
export const IconDollarSign = (props) => <Icon name="DollarSign" {...props} />;
export const IconCreditCard = (props) => <Icon name="CreditCard" {...props} />;
export const IconBarChart2 = (props) => <Icon name="BarChart2" {...props} />;
export const IconPieChart = (props) => <Icon name="PieChart" {...props} />;
export const IconTrendingUp = (props) => <Icon name="TrendingUp" {...props} />;
export const IconTrendingDown = (props) => <Icon name="TrendingDown" {...props} />;
export const IconPlus = (props) => <Icon name="Plus" {...props} />;
export const IconMinus = (props) => <Icon name="Minus" {...props} />;
export const IconEdit = (props) => <Icon name="Pencil" {...props} />;
export const IconTrash = (props) => <Icon name="Trash2" {...props} />;
export const IconSearch = (props) => <Icon name="Search" {...props} />;
export const IconFilter = (props) => <Icon name="Filter" {...props} />;
export const IconDownload = (props) => <Icon name="Download" {...props} />;
export const IconUpload = (props) => <Icon name="Upload" {...props} />;
export const IconMail = (props) => <Icon name="Mail" {...props} />;
export const IconPhone = (props) => <Icon name="Phone" {...props} />;
export const IconMapPin = (props) => <Icon name="MapPin" {...props} />;
export const IconCalendar = (props) => <Icon name="Calendar" {...props} />;
export const IconClock = (props) => <Icon name="Clock" {...props} />;
export const IconCheck = (props) => <Icon name="Check" {...props} />;
export const IconCheckCircle = (props) => <Icon name="CheckCircle" {...props} />;
export const IconX = (props) => <Icon name="X" {...props} />;
export const IconXCircle = (props) => <Icon name="XCircle" {...props} />;
export const IconAlertCircle = (props) => <Icon name="AlertCircle" {...props} />;
export const IconAlertTriangle = (props) => <Icon name="AlertTriangle" {...props} />;
export const IconInfo = (props) => <Icon name="Info" {...props} />;
export const IconChevronDown = (props) => <Icon name="ChevronDown" {...props} />;
export const IconChevronUp = (props) => <Icon name="ChevronUp" {...props} />;
export const IconChevronLeft = (props) => <Icon name="ChevronLeft" {...props} />;
export const IconChevronRight = (props) => <Icon name="ChevronRight" {...props} />;
export const IconMenu = (props) => <Icon name="Menu" {...props} />;
export const IconMoreVertical = (props) => <Icon name="MoreVertical" {...props} />;
export const IconMoreHorizontal = (props) => <Icon name="MoreHorizontal" {...props} />;
export const IconLogOut = (props) => <Icon name="LogOut" {...props} />;
export const IconLogIn = (props) => <Icon name="LogIn" {...props} />;
export const IconEye = (props) => <Icon name="Eye" {...props} />;
export const IconEyeOff = (props) => <Icon name="EyeOff" {...props} />;
export const IconLock = (props) => <Icon name="Lock" {...props} />;
export const IconUnlock = (props) => <Icon name="Unlock" {...props} />;
export const IconBell = (props) => <Icon name="Bell" {...props} />;
export const IconStar = (props) => <Icon name="Star" {...props} />;
export const IconHeart = (props) => <Icon name="Heart" {...props} />;
export const IconBuilding = (props) => <Icon name="Building2" {...props} />;
export const IconBuilding2 = (props) => <Icon name="Building" {...props} />;
export const IconClipboard = (props) => <Icon name="ClipboardList" {...props} />;
export const IconRefresh = (props) => <Icon name="RefreshCw" {...props} />;
export const IconLoader = (props) => <Icon name="Loader2" {...props} />;
export const IconSend = (props) => <Icon name="Send" {...props} />;
export const IconPrinter = (props) => <Icon name="Printer" {...props} />;
export const IconExternalLink = (props) => <Icon name="ExternalLink" {...props} />;
export const IconCopy = (props) => <Icon name="Copy" {...props} />;
export const IconSave = (props) => <Icon name="Save" {...props} />;
export const IconFile = (props) => <Icon name="File" {...props} />;
export const IconFolder = (props) => <Icon name="Folder" {...props} />;
export const IconImage = (props) => <Icon name="Image" {...props} />;
export const IconGrid = (props) => <Icon name="LayoutGrid" {...props} />;
export const IconList = (props) => <Icon name="List" {...props} />;
export const IconArrowUp = (props) => <Icon name="ArrowUp" {...props} />;
export const IconArrowDown = (props) => <Icon name="ArrowDown" {...props} />;
export const IconArrowLeft = (props) => <Icon name="ArrowLeft" {...props} />;
export const IconArrowRight = (props) => <Icon name="ArrowRight" {...props} />;
export const IconSun = (props) => <Icon name="Sun" {...props} />;
export const IconMoon = (props) => <Icon name="Moon" {...props} />;
export const IconGlobe = (props) => <Icon name="Globe" {...props} />;
export const IconShield = (props) => <Icon name="Shield" {...props} />;
export const IconKey = (props) => <Icon name="Key" {...props} />;
export const IconLink = (props) => <Icon name="Link" {...props} />;
export const IconBox = (props) => <Icon name="Box" {...props} />;
export const IconShoppingCart = (props) => <Icon name="ShoppingCart" {...props} />;
export const IconReceipt = (props) => <Icon name="Receipt" {...props} />;
export const IconWallet = (props) => <Icon name="Wallet" {...props} />;
export const IconArchive = (props) => <Icon name="Archive" {...props} />;
export const IconHistory = (props) => <Icon name="History" {...props} />;
export const IconActivity = (props) => <Icon name="Activity" {...props} />;
export const IconLayers = (props) => <Icon name="Layers" {...props} />;
export const IconZap = (props) => <Icon name="Zap" {...props} />;
export const IconTarget = (props) => <Icon name="Target" {...props} />;
export const IconAward = (props) => <Icon name="Award" {...props} />;
export const IconThumbsUp = (props) => <Icon name="ThumbsUp" {...props} />;
export const IconThumbsDown = (props) => <Icon name="ThumbsDown" {...props} />;

export default Icon;
