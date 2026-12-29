import {
  Home,
  Menu,
  Info,
  Users,
  Image as ImageIcon,
  Sparkles,
  Newspaper,
  CalendarCheck,
  Phone,
  Settings
} from 'lucide-react'

export const coreNavigation = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: Home, end: false, title: 'System Overview', permission: 'dashboard.view' },
  { to: '/admin/navbar', label: 'Navbar Menu', icon: Menu, title: 'Navbar Management', permission: 'navbar.list' },
  { to: '/admin/about-us', label: 'About Us', icon: Info, title: 'About Kshatriya Samaj', permission: 'about-us.list' },
  { to: '/admin/management', label: 'Management', icon: Users, title: 'Management Committee & Trustees', permission: 'management.list' },
  { to: '/admin/banners', label: 'Banners', icon: ImageIcon, title: 'Banner Slider', permission: 'banners.list' },
  { to: '/admin/activities', label: 'Samaj Activities', icon: Sparkles, title: 'Kshatriya Samaj Activities', permission: 'activities.list' },
  { to: '/admin/news-events', label: 'News & Events', icon: Newspaper, title: 'Latest News & Events', permission: 'news-events.list' },
  { to: '/admin/bookings', label: 'Wadi Bookings', icon: CalendarCheck, title: 'Wadi Booking Requests', permission: 'bookings.list' },
  { to: '/admin/contact-us', label: 'Contact Us', icon: Phone, title: 'Contact Us Page', permission: 'settings.edit' },
  { to: '/admin/settings', label: 'Site & Theme Config', icon: Settings, title: 'Site Settings & Theme', permission: 'settings.edit' }
]

export const routeTitles = coreNavigation.reduce(
  (acc, item) => ({ ...acc, [item.to]: item.title }),
  {}
)
