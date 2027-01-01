'use client'

import React, { useState, useRef, useEffect, useContext } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  MapPin, Clock, Facebook, Instagram, Twitter, Youtube, MessageCircle,
  Menu, X, ChevronDown, LogIn, LogOut, LayoutDashboard, CalendarCheck
} from 'lucide-react'
import { assetUrl } from '../../lib/api'
import { logoImg } from '../../assets/kshatriya'
import { AuthContext } from '../../context/AuthContext'
import { isAdminUser } from '../ProtectedRoute'
import { toast } from '../../lib/toast'

const DEFAULT_NAVBAR = [
  { id: 'default-home', label: 'Home', link: '/', sub_items: [] },
  {
    id: 'default-about',
    label: 'About',
    link: '#',
    sub_items: [{ label: 'About Kshatriya Samaj', link: '/about-us' }]
  },
  {
    id: 'default-management',
    label: 'Management',
    link: '#',
    sub_items: [
      { label: 'Shradhanjali', link: '#' },
      { label: 'Trustee & EX-President', link: '/trustee-and-ex-president' },
      { label: 'Managing Committee', link: '/managing-committee' },
      { label: 'Election Managing Committee', link: '#' }
    ]
  },
  {
    id: 'default-activities',
    label: 'Activities',
    link: '#activities',
    sub_items: [
      { label: 'Samuh Lagan', link: '/samuh-lagan' },
      { label: 'Digital Facility X-Ray Machine', link: '/digital-x-ray-machine' },
      { label: 'Free Eye Camp', link: '/free-eye-checkup' },
      { label: 'Election of Managing Committee', link: '#activities' },
      { label: 'Vidhyarthi Utkarsh Yojna', link: '/vidhyarthi-utkarsh-yojna' },
      { label: 'Garden', link: '#activities' }
    ]
  },
  { id: 'default-medical', label: 'Medical Facilities', link: '#', sub_items: [] },
  {
    id: 'default-media',
    label: 'Media',
    link: '/news-and-media',
    sub_items: [
      { label: 'News/Events', link: '/news-and-media' }
    ]
  },
  { id: 'default-contact', label: 'Contact', link: '/contact-us', sub_items: [] }
]

const renderNavLink = (item, className, onClick, children) => {
  const href = item.link || '#'
  const isExternal = /^https?:\/\//i.test(href)
  if (isExternal || item.open_in_new_tab) {
    return (
      <a
        href={href}
        target={item.open_in_new_tab ? '_blank' : undefined}
        rel={item.open_in_new_tab ? 'noopener noreferrer' : undefined}
        className={className}
        onClick={onClick}
      >
        {children}
      </a>
    )
  }
  if (href.startsWith('#') || href.endsWith('.html')) {
    return (
      <a href={href} className={className} onClick={onClick}>
        {children}
      </a>
    )
  }
  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  )
}

export default function WebHeader({ siteConfig = {}, navbar = [] }) {
  const { user, token, logout } = useContext(AuthContext)
  const router = useRouter()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [openMobileDropdown, setOpenMobileDropdown] = useState(null)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const mobileMenuRef = useRef(null)
  const userMenuRef = useRef(null)

  const isAuthenticated = Boolean(token && user)
  const isAdmin = isAdminUser(user)
  const displayName = user?.name || user?.full_name || 'Member'
  const userInitial = displayName.charAt(0).toUpperCase() || 'U'

  const handleLogout = () => {
    setIsUserMenuOpen(false)
    setIsMobileMenuOpen(false)
    logout()
    toast.success('Logged out successfully')
    router.push('/')
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setIsMobileMenuOpen(false)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false)
      }
    }
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false)
        setIsUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const menuItems = Array.isArray(navbar) && navbar.length > 0 ? navbar : DEFAULT_NAVBAR
  const accentColor =
    siteConfig.primaryColor && siteConfig.primaryColor !== '#1565C0'
      ? siteConfig.primaryColor
      : '#eaa68b'
  const buttonColor =
    siteConfig.buttonColor && siteConfig.buttonColor !== '#1976D2' && siteConfig.buttonColor !== '#1565C0'
      ? siteConfig.buttonColor
      : accentColor
  const ctaLink = siteConfig.cta_link && siteConfig.cta_link !== '#' ? siteConfig.cta_link : '/book-wadi'
  const isExternalCta = /^https?:\/\//i.test(ctaLink)

  const address = siteConfig.address || 'Singapuri Wadi, Salabatpura, Surat - 395003.'
  const timing = siteConfig.timing || 'Monday - Saturday 08.00 - 18.00'
  const logoSrc = siteConfig.webLogo
    ? assetUrl(siteConfig.webLogo)
    : logoImg

  const socialLinks = [
    { icon: Instagram, href: siteConfig.instagram || '#', label: 'Instagram' },
    { icon: Facebook, href: siteConfig.facebook || '#', label: 'Facebook' },
    { icon: Youtube, href: siteConfig.youtube || '#', label: 'YouTube' },
    ...(siteConfig.twitter ? [{ icon: Twitter, href: siteConfig.twitter, label: 'Twitter' }] : []),
    ...(siteConfig.whatsapp ? [{ icon: MessageCircle, href: siteConfig.whatsapp, label: 'WhatsApp' }] : [])
  ]

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white shadow-md' : 'bg-white shadow-xs'}`}>
      {/* Topbar matching #303030 with #eaa68b icons */}
      <div className="hidden md:block bg-[#303030] text-white/80 text-[14px] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center justify-between py-2">
          <div className="flex items-center gap-8 flex-wrap">
            <a href="#footer-contact" className="flex items-center gap-2 hover:text-white transition-colors">
              <MapPin className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
              <span>{address}</span>
            </a>
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
              <span>{timing}</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            {socialLinks.map((social) => {
              const Icon = social.icon
              const isReal = social.href && social.href !== '#'
              return (
                <a
                  key={social.label}
                  href={social.href}
                  target={isReal ? '_blank' : undefined}
                  rel={isReal ? 'noopener noreferrer' : undefined}
                  aria-label={social.label}
                  className="text-white/85 hover:text-white transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              )
            })}
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between py-3 gap-4">
          <Link href="/" className="flex items-center shrink-0">
            <img
              src={logoSrc}
              alt={siteConfig.name || 'Shri Surat Kshatriya Samaj Trust'}
              className="h-14 sm:h-16 w-auto max-w-[200px] object-contain"
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-5 xl:gap-7 flex-1 justify-center">
            {menuItems.map((item) => {
              const hasSub = Array.isArray(item.sub_items) && item.sub_items.length > 0
              return (
                <div key={item.id || item.label} className="relative group py-2 shrink-0">
                  {renderNavLink(
                    item,
                    'inline-flex items-center gap-1 whitespace-nowrap text-[15px] font-semibold tracking-[0.5px] text-[#363F4B] hover:text-[#eaa68b] transition-colors',
                    undefined,
                    <>
                      <span>{item.label}</span>
                      {hasSub && <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />}
                    </>
                  )}

                  {hasSub && (
                    <div className="absolute left-0 top-full pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                      <div className="w-64 bg-white rounded-md shadow-xl border border-slate-100 py-2">
                        {item.sub_items.map((sub, idx) => (
                          <React.Fragment key={sub.id || `${sub.label}-${idx}`}>
                            {renderNavLink(
                              sub,
                              'block px-5 py-2 text-[14px] font-medium text-[#363F4B] hover:bg-[#eaa68b] hover:text-white transition-colors',
                              undefined,
                              sub.label
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {isExternalCta ? (
              <a
                href={ctaLink}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center justify-center rounded-[30px] px-6 py-2.5 text-[14px] font-semibold text-white transition-colors duration-300 hover:!bg-[#363F4B]"
                style={{ backgroundColor: buttonColor }}
              >
                {siteConfig.cta_label || 'Book a Wadi'}
              </a>
            ) : (
              <Link
                href={ctaLink}
                className="hidden sm:inline-flex items-center justify-center rounded-[30px] px-6 py-2.5 text-[14px] font-semibold text-white transition-colors duration-300 hover:!bg-[#363F4B]"
                style={{ backgroundColor: buttonColor }}
              >
                {siteConfig.cta_label || 'Book a Wadi'}
              </Link>
            )}

            {!isAuthenticated ? (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-[30px] border border-[#000046] px-5 py-2 text-[14px] font-semibold text-[#000046] hover:bg-[#000046] hover:text-white transition-colors duration-200"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
            ) : (
              <div className="relative hidden sm:block" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-[30px] border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-[14px] font-semibold text-[#363F4B] transition-colors cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-[#000046] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {userInitial}
                  </span>
                  <span className="max-w-[120px] truncate">{displayName}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-sm font-bold text-[#363F4B] truncate">{displayName}</p>
                      {user?.email ? (
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                      ) : null}
                      {user?.mobile_number ? (
                        <p className="text-xs text-slate-400 mt-0.5">{user.mobile_number}</p>
                      ) : null}
                    </div>

                    <Link
                      href="/dashboard"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#363F4B] hover:bg-slate-50 hover:text-[#000046] transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#000046]" />
                      <span>Member Portal</span>
                    </Link>

                    <Link
                      href="/book-wadi?tab=my-bookings"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#363F4B] hover:bg-slate-50 hover:text-[#000046] transition-colors"
                    >
                      <CalendarCheck className="w-4 h-4 text-[#000046]" />
                      <span>My Bookings</span>
                    </Link>

                    {isAdmin && (
                      <Link
                        href="/admin/dashboard"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#363F4B] hover:bg-slate-50 hover:text-[#000046] transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#000046]" />
                        <span>Admin Panel</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle menu"
              className="lg:hidden p-2 rounded-lg text-[#363F4B] hover:bg-slate-100"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <nav ref={mobileMenuRef} className="lg:hidden py-4 border-t border-slate-100 space-y-1">
            {menuItems.map((item) => {
              const hasSub = Array.isArray(item.sub_items) && item.sub_items.length > 0
              const isOpen = openMobileDropdown === (item.id || item.label)
              return (
                <div key={item.id || item.label}>
                  <div className="flex items-center justify-between border-b border-slate-100">
                    {renderNavLink(
                      item,
                      'flex-1 px-2 py-2.5 text-[15px] font-semibold text-[#363F4B]',
                      () => !hasSub && setIsMobileMenuOpen(false),
                      item.label
                    )}
                    {hasSub && (
                      <button
                        type="button"
                        onClick={() => setOpenMobileDropdown(isOpen ? null : (item.id || item.label))}
                        className="p-2 text-slate-500"
                      >
                        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                    )}
                  </div>
                  {hasSub && isOpen && (
                    <div className="pl-4 space-y-1 py-1 bg-slate-50/70">
                      {item.sub_items.map((sub, idx) => (
                        <React.Fragment key={sub.id || `${sub.label}-${idx}`}>
                          {renderNavLink(
                            sub,
                            'block px-3 py-2 text-sm text-[#414b5a] hover:text-[#eaa68b]',
                            () => setIsMobileMenuOpen(false),
                            sub.label
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
            <div className="pt-3 space-y-2.5">
              {isExternalCta ? (
                <a
                  href={ctaLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block w-full text-center rounded-[30px] px-6 py-2.5 text-[15px] font-semibold text-white"
                  style={{ backgroundColor: buttonColor }}
                >
                  {siteConfig.cta_label || 'Book a Wadi'}
                </a>
              ) : (
                <Link
                  href={ctaLink}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block w-full text-center rounded-[30px] px-6 py-2.5 text-[15px] font-semibold text-white"
                  style={{ backgroundColor: buttonColor }}
                >
                  {siteConfig.cta_label || 'Book a Wadi'}
                </Link>
              )}

              {!isAuthenticated ? (
                <Link
                  href="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-[30px] border border-[#000046] px-6 py-2.5 text-[15px] font-semibold text-[#000046] hover:bg-[#000046] hover:text-white transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login / Register</span>
                </Link>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-[#000046] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {userInitial}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#363F4B] truncate">{displayName}</p>
                      {user?.email ? <p className="text-xs text-slate-500 truncate">{user.email}</p> : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href="/book-wadi?tab=my-bookings"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex-1 text-center rounded-lg border border-slate-200 bg-white text-[#363F4B] py-2 text-xs font-semibold"
                    >
                      My Bookings
                    </Link>
                    {isAdmin && (
                      <Link
                        href="/admin/dashboard"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex-1 text-center rounded-lg bg-[#000046] text-white py-2 text-xs font-semibold"
                      >
                        Admin Panel
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex-1 text-center rounded-lg border border-rose-200 bg-white text-rose-600 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  )
}
