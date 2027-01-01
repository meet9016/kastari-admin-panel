'use client'

import React, { useContext, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Home,
  User,
  CreditCard,
  Search,
  Users,
  Heart,
  Newspaper,
  MessageSquare,
  BarChart2,
  Image as ImageIcon,
  Bell,
  HelpCircle,
  Building2,
  Briefcase,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  X,
  FolderOpen,
  LayoutDashboard
} from 'lucide-react'
import { AuthContext } from '../../context/AuthContext'
import { isAdminUser } from '../../components/ProtectedRoute'
import ThemePicker from '../../components/ThemePicker'
import api, { assetUrl, formatDate, getCommunityFullName } from '../../lib/api'
import { logoImg } from '../../assets/kshatriya'
import { MEMBER_PORTAL_ENDPOINTS } from '../../utils/endpoints'
import { confirm } from '../../lib/confirm'
import { toast } from '../../lib/toast'
import MemberProfileTab from './MemberProfileTab'
import MemberDirectoryFamilyTab from './MemberDirectoryFamilyTab'
import MemberMatrimonialTab from './MemberMatrimonialTab'
import MemberCommunityTab from './MemberCommunityTab'
import MemberBusinessCareerTab from './MemberBusinessCareerTab'
import MemberCommitteeDonorsTab from './MemberCommitteeDonorsTab'
import WadiBooking from '../websitePages/WadiBooking'

const MEMBER_NAV = [
  { key: 'overview', label: 'Dashboard', icon: Home },
  { key: 'directory', label: 'Member Directory', icon: Search },
  { key: 'family', label: 'Family Tree', icon: Users },
  { key: 'matrimonial', label: 'My Matrimonial', icon: Heart },
  { key: 'news', label: 'News & Events', icon: Newspaper },
  { key: 'businesses', label: 'My Businesses', icon: Building2 },
  { key: 'jobs', label: 'My Jobs', icon: Briefcase },
  { key: 'committee', label: 'Committee', icon: Users },
  { key: 'donors', label: 'Donations', icon: Heart },
  { key: 'wadi-booking', label: 'Book a Wadi', icon: CalendarCheck },
  {
    key: 'community-group',
    label: 'Community',
    icon: FolderOpen,
    children: [
      { key: 'posts', label: 'My Posts & Wishes', icon: MessageSquare },
      { key: 'polls', label: 'Polls', icon: BarChart2 },
      { key: 'albums', label: 'Photo Albums', icon: ImageIcon },
      { key: 'notifications', label: 'Notifications', icon: Bell },
      { key: 'help', label: 'Help & Blood Req', icon: HelpCircle }
    ]
  }
]

const ALL_KEYS = ['profile', 'id-card', ...MEMBER_NAV.flatMap((n) => (Array.isArray(n.children) ? n.children.map((c) => c.key) : [n.key]))]

export default function MemberPortal() {
  const { user, token, loading: authLoading, logout } = useContext(AuthContext)
  const router = useRouter()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get('tab')
  const validInitial = ALL_KEYS.includes(tabParam) ? tabParam : 'overview'

  const [activeKey, setActiveKey] = useState(validInitial)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [communityOpen, setCommunityOpen] = useState(['posts', 'polls', 'albums', 'notifications', 'help'].includes(validInitial))
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [webTheme, setWebTheme] = useState({ webLogo: '', name: '' })
  const [overview, setOverview] = useState(null)
  const dropdownRef = useRef(null)

  useEffect(() => {
    if (authLoading) return
    if (!token || !user) {
      router.replace('/login?redirect=/dashboard')
    }
  }, [authLoading, token, user, router])

  useEffect(() => {
    if (tabParam && ALL_KEYS.includes(tabParam)) {
      setActiveKey(tabParam)
      if (['posts', 'polls', 'albums', 'notifications', 'help'].includes(tabParam)) {
        setCommunityOpen(true)
      }
    }
  }, [tabParam])

  useEffect(() => {
    const loadTheme = () => {
      setWebTheme({
        webLogo: localStorage.getItem('web_webLogo') || localStorage.getItem('web_logo') || '',
        name: localStorage.getItem('web_name') || getCommunityFullName()
      })
    }
    loadTheme()
    window.addEventListener('storage', loadTheme)
    window.addEventListener('web-theme-updated', loadTheme)
    return () => {
      window.removeEventListener('storage', loadTheme)
      window.removeEventListener('web-theme-updated', loadTheme)
    }
  }, [])

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  useEffect(() => {
    if (!token || !user || activeKey !== 'overview') return
    api.get(MEMBER_PORTAL_ENDPOINTS.OVERVIEW, { silent: true })
      .then((res) => setOverview(res.data?.data || {}))
      .catch(() => {})
  }, [token, user, activeKey])

  const selectSection = (key) => {
    setActiveKey(key)
    setSidebarOpen(false)
    router.replace(`/dashboard?tab=${key}`)
  }

  const handleLogout = async () => {
    setDropdownOpen(false)
    if (!await confirm('Are you sure you want to logout?', { confirmText: 'Yes', cancelText: 'Cancel' })) return
    logout()
    toast.success('Logged out successfully')
    router.push('/login')
  }

  if (authLoading || !token || !user) {
    return (
      <div className="h-screen flex items-center justify-center bg-background font-sans text-text-secondary">
        <div className="animate-pulse text-sm font-medium">Loading Member Portal...</div>
      </div>
    )
  }

  const counts = overview?.counts || {}
  const displayName = user.name || user.full_name || 'Member'
  const isAdmin = isAdminUser(user)

  return (
    <div className="h-screen flex bg-background text-text overflow-hidden font-sans">
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary-glow blur-[120px] animate-pulse-slow pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-primary-glow blur-[120px] animate-pulse-slow pointer-events-none" />

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar matching Admin Panel Sidebar.jsx */}
      <aside
        className={`fixed left-0 top-0 z-50 lg:z-30 flex h-screen w-64 flex-col justify-between border-r border-border bg-surface px-3 py-4 shadow-glass transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="mb-4 relative flex shrink-0 items-center justify-center px-3 py-3 border-b border-border/50">
          <img
            src={webTheme.webLogo ? assetUrl(webTheme.webLogo) : logoImg}
            alt={webTheme.name || 'Shri Surat Kshatriya Samaj Trust'}
            className="h-16 w-auto max-w-[200px] object-contain"
          />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="absolute right-2 top-2 p-1 rounded-lg text-text-secondary hover:text-text hover:bg-surface-secondary lg:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-1 custom-scrollbar">
          {MEMBER_NAV.map((item) => {
            if (Array.isArray(item.children)) {
              const hasActive = item.children.some((c) => c.key === activeKey)
              const Icon = item.icon
              return (
                <div key={item.key} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setCommunityOpen((p) => !p)}
                    className={`group flex min-h-10 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[13.5px] transition-all duration-200 cursor-pointer ${
                      hasActive
                        ? 'border-primary/25 bg-primary/10 text-primary font-bold'
                        : 'border-transparent text-text-secondary/90 font-medium hover:bg-surface-secondary hover:text-text'
                    }`}
                  >
                    <Icon className={`h-4.5 w-4.5 shrink-0 ${hasActive ? 'text-primary' : 'text-text-secondary group-hover:text-text'}`} />
                    <span className="truncate tracking-tight">{item.label}</span>
                    {communityOpen ? <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-75" /> : <ChevronRight className="ml-auto h-4 w-4 shrink-0 opacity-75" />}
                  </button>
                  {communityOpen && (
                    <div className="ml-3 pl-2.5 border-l border-border/80 space-y-1">
                      {item.children.map((child) => {
                        const ChildIcon = child.icon
                        const active = activeKey === child.key
                        return (
                          <button
                            key={child.key}
                            type="button"
                            onClick={() => selectSection(child.key)}
                            className={`group flex min-h-9 w-full items-center gap-3 rounded-xl border px-3 py-2 text-[13px] transition-all duration-200 cursor-pointer ${
                              active
                                ? 'text-white font-bold shadow-md border-transparent bg-primary'
                                : 'border-transparent text-text-secondary/90 font-medium hover:bg-surface-secondary hover:text-text'
                            }`}
                          >
                            <ChildIcon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-text-secondary group-hover:text-text'}`} />
                            <span className="truncate tracking-tight">{child.label}</span>
                            {active ? <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-white shadow-sm" /> : null}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            }

            const Icon = item.icon
            const active = activeKey === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => selectSection(item.key)}
                className={`group flex min-h-10 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[13.5px] transition-all duration-200 cursor-pointer ${
                  active
                    ? 'text-white font-bold shadow-md border-transparent bg-primary'
                    : 'border-transparent text-text-secondary/90 font-medium hover:bg-surface-secondary hover:text-text'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 shrink-0 ${active ? 'text-white' : 'text-text-secondary group-hover:text-text'}`} />
                <span className="truncate tracking-tight">{item.label}</span>
                {active ? <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-white shadow-sm" /> : null}
              </button>
            )
          })}
        </nav>
      </aside>

      {/* Main Content Area matching Admin Panel Layout.jsx + Header.jsx */}
      <div className="flex-1 flex flex-col h-screen lg:pl-64 transition-all duration-300 overflow-hidden w-full">
        <header className="sticky top-0 z-40 flex items-center justify-between px-3 sm:px-6 lg:px-8 h-[70px] sm:h-[80px] bg-surface border-b border-border shadow-glass-md backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((p) => !p)}
              className="p-2 rounded-xl text-text hover:bg-surface-secondary border border-border lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5 text-primary" />
            </button>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-border bg-surface-secondary/50 hover:bg-surface-secondary text-text hover:text-primary transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-primary" />
              <span>View Website</span>
            </a>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <ThemePicker />
            <span className="w-px h-6 bg-border" />
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((p) => !p)}
                className="flex items-center gap-3 p-1.5 pr-2.5 rounded-2xl hover:bg-surface-secondary/70 border border-transparent hover:border-border transition-all cursor-pointer text-left"
              >
                <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:flex flex-col">
                  <div className="text-sm font-bold text-text flex items-center gap-1.5">
                    <span>{displayName}</span>
                    <ChevronDown className={`w-3.5 h-3.5 text-text-secondary transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                  </div>
                  <div className="text-xs text-primary font-bold">Member</div>
                </div>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-surface border border-border rounded-2xl shadow-xl p-1.5 z-50 space-y-1">
                  <button
                    type="button"
                    onClick={() => { setDropdownOpen(false); selectSection('profile') }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-text hover:bg-surface-secondary cursor-pointer"
                  >
                    <User className="w-4 h-4 text-primary" /> My Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDropdownOpen(false); selectSection('id-card') }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-text hover:bg-surface-secondary cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4 text-primary" /> Digital ID Card
                  </button>
                  {isAdmin && (
                    <Link
                      href="/admin/dashboard"
                      onClick={() => setDropdownOpen(false)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-text hover:bg-surface-secondary"
                    >
                      <LayoutDashboard className="w-4 h-4 text-primary" /> Admin Panel
                    </Link>
                  )}
                  <div className="h-px bg-border/60 my-1" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto animate-fade-in">
          <div className="max-w-[1500px] w-full mx-auto px-3 sm:px-6 lg:px-8 pt-5 pb-10 space-y-6">
            {activeKey === 'overview' && (
              <div className="space-y-6 animate-slide-up">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-text tracking-tight">Welcome, {displayName}</h2>
                    <p className="text-sm text-text-secondary mt-0.5">
                      Quick overview of your community directory, events, jobs, businesses, and updates.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => selectSection('id-card')}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-secondary text-xs font-semibold text-text cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4 text-primary" /> My ID Card
                    </button>
                    <button
                      type="button"
                      onClick={() => selectSection('wadi-booking')}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm cursor-pointer"
                    >
                      <CalendarCheck className="w-4 h-4" /> Book a Wadi
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    { label: 'Members', val: counts.members ?? 0, key: 'directory' },
                    { label: 'Matrimonial', val: counts.matrimonial ?? 0, key: 'matrimonial' },
                    { label: 'Events', val: counts.events ?? 0, key: 'news' },
                    { label: 'Businesses', val: counts.businesses ?? 0, key: 'businesses' },
                    { label: 'Jobs', val: counts.jobs ?? 0, key: 'jobs' },
                    { label: 'Notifications', val: counts.notifications ?? 0, key: 'notifications' }
                  ].map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => selectSection(s.key)}
                      className="text-left bg-surface border border-border hover:border-primary/40 rounded-2xl p-4 shadow-sm transition-all cursor-pointer"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">{s.label}</p>
                      <p className="text-2xl font-bold text-text mt-1">{s.val}</p>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                      <h3 className="text-sm font-bold text-text">Latest News &amp; Events</h3>
                      <button type="button" onClick={() => selectSection('news')} className="text-xs font-semibold text-primary hover:underline cursor-pointer">View all</button>
                    </div>
                    <div className="divide-y divide-border/70">
                      {(overview?.recentNews || []).length === 0 ? (
                        <p className="p-8 text-center text-xs text-text-secondary">No news or events yet.</p>
                      ) : overview.recentNews.map((n) => (
                        <div key={n.id} className="px-5 py-3.5 text-xs">
                          <p className="font-semibold text-text truncate">{n.title}</p>
                          <p className="text-text-secondary mt-0.5">{n.category} • {formatDate(n.date)}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                      <h3 className="text-sm font-bold text-text">Recent Notifications</h3>
                      <button type="button" onClick={() => selectSection('notifications')} className="text-xs font-semibold text-primary hover:underline cursor-pointer">View all</button>
                    </div>
                    <div className="divide-y divide-border/70">
                      {(overview?.recentNotifications || []).length === 0 ? (
                        <p className="p-8 text-center text-xs text-text-secondary">No notifications yet.</p>
                      ) : overview.recentNotifications.map((n) => (
                        <div key={n.id} className="px-5 py-3.5 text-xs">
                          <p className="font-semibold text-text truncate">{n.title}</p>
                          <p className="text-text-secondary line-clamp-1 mt-0.5">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                      <h3 className="text-sm font-bold text-text">Upcoming Birthdays &amp; Wishes</h3>
                      <button type="button" onClick={() => selectSection('posts')} className="text-xs font-semibold text-primary hover:underline cursor-pointer">Send Wish</button>
                    </div>
                    <div className="divide-y divide-border/70">
                      {(overview?.celebrations || []).length === 0 ? (
                        <p className="p-8 text-center text-xs text-text-secondary">No upcoming celebrations in 30 days.</p>
                      ) : overview.celebrations.map((c) => (
                        <div key={c.id} className="px-5 py-3.5 text-xs flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-text truncate">{c.name}</p>
                            <p className="text-text-secondary capitalize">{c.type}{c.city ? ` • ${c.city}` : ''}</p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold shrink-0">
                            {c.daysAway === 0 ? 'Today!' : `In ${c.daysAway}d`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(activeKey === 'profile' || activeKey === 'id-card') && (
              <MemberProfileTab section={activeKey} />
            )}

            {(activeKey === 'directory' || activeKey === 'family') && (
              <MemberDirectoryFamilyTab section={activeKey} />
            )}

            {activeKey === 'matrimonial' && <MemberMatrimonialTab />}

            {['news', 'posts', 'polls', 'albums', 'notifications', 'help'].includes(activeKey) && (
              <MemberCommunityTab section={activeKey} />
            )}

            {(activeKey === 'businesses' || activeKey === 'jobs') && (
              <MemberBusinessCareerTab section={activeKey} />
            )}

            {(activeKey === 'committee' || activeKey === 'donors') && (
              <MemberCommitteeDonorsTab section={activeKey} onOpenBooking={() => selectSection('wadi-booking')} />
            )}

            {activeKey === 'wadi-booking' && <WadiBooking />}
          </div>
        </main>
      </div>
    </div>
  )
}
