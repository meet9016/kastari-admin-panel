import {
  Home,
  Menu,
  Info,
  Users,
  UserCheck,
  HeartHandshake,
  Briefcase,
  Heart,
  Bell,
  BarChart2,
  BarChart3,
  ShieldCheck,
  Image as ImageIcon,
  Sparkles,
  Newspaper,
  CalendarCheck,
  Phone,
  Settings,
  FolderOpen,
  MapPin,
  Globe,
  Map
} from 'lucide-react'

export const coreNavigation = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: Home, end: false, title: 'System Overview', permission: 'dashboard.view' },
  { to: '/admin/members', label: 'Members', icon: UserCheck, title: 'Members & Registration Approvals', permission: 'members.list' },
  { to: '/admin/family-matrimonial', label: 'Family & Matrimonial', icon: HeartHandshake, title: 'Family & Matrimonial Data', permission: 'family-matrimonial.list' },
  { to: '/admin/business-jobs', label: 'Business & Jobs', icon: Briefcase, title: 'Business & Job Listings', permission: 'business-jobs.list' },
  { to: '/admin/donors-requests', label: 'Donors', icon: Heart, title: 'Donors & Donations', permission: 'donors-requests.list' },
  { to: '/admin/management', label: 'Management', icon: Users, title: 'Management Committee & Trustees', permission: 'management.list' },
  { to: '/admin/activities', label: 'Activities', icon: Sparkles, title: 'Activities', permission: 'activities.list' },
  { to: '/admin/news-events', label: 'News & Events', icon: Newspaper, title: 'Latest News & Events', permission: 'news-events.list' },
  { to: '/admin/polls', label: 'Polls', icon: BarChart2, title: 'Community Polls', permission: 'polls.list' },
  { to: '/admin/bookings', label: 'Wadi Bookings', icon: CalendarCheck, title: 'Wadi Booking Requests', permission: 'bookings.list' },
  {
    key: 'master',
    label: 'Master',
    icon: MapPin,
    children: [
      { to: '/admin/master?tab=countries', label: 'Countries', icon: Globe, title: 'Country Master', permission: 'master.list' },
      { to: '/admin/master?tab=states', label: 'States', icon: Map, title: 'State Master', permission: 'master.list' },
      { to: '/admin/master?tab=cities', label: 'Cities', icon: MapPin, title: 'City Master', permission: 'master.list' }
    ]
  },
  { to: '/admin/settings', label: 'Site & Theme Config', icon: Settings, title: 'Site Settings & Theme', permission: 'settings.edit' },
  {
    key: 'other',
    label: 'Other',
    icon: FolderOpen,
    children: [
      { to: '/admin/contact-us', label: 'Contact Us', icon: Phone, title: 'Contact Us Page', permission: 'settings.edit' },
      { to: '/admin/about-us', label: 'About Us', icon: Info, title: 'About Kshatriya Samaj', permission: 'about-us.list' },
      { to: '/admin/reports', label: 'Reports', icon: BarChart3, title: 'Reports & Analytics', permission: 'reports.list' },
      { to: '/admin/navbar', label: 'Navbar Menu', icon: Menu, title: 'Navbar Management', permission: 'navbar.list' },
      { to: '/admin/banners', label: 'Banners', icon: ImageIcon, title: 'Banner Slider', permission: 'banners.list' },
      { to: '/admin/notifications', label: 'Notifications', icon: Bell, title: 'Notifications & Broadcasts', permission: 'notifications.list' },
      { to: '/admin/roles', label: 'Roles & App Settings', icon: ShieldCheck, title: 'User Roles & Application Settings', permission: 'roles.list' }
    ]
  }
]

export const routeTitles = coreNavigation.reduce((acc, item) => {
  if (Array.isArray(item.children)) {
    item.children.forEach((child) => {
      acc[child.to] = child.title
      const basePath = child.to.split('?')[0]
      if (!acc[basePath]) acc[basePath] = item.label
    })
  } else {
    acc[item.to] = item.title
  }
  return acc
}, {})
