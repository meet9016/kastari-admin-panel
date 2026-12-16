import React, { useContext, useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { coreNavigation } from '../config/navigation'
import { hasPermission } from '../lib/permissions'
import { getCommunityFullName, assetUrl } from '../lib/api'

const LinkItem = ({ to, icon: Icon, label, end, onClick }) => {
  const location = useLocation()
  const isDashboardActive =
    (to === '/admin' || to === '/admin/dashboard') &&
    (location.pathname === '/admin' ||
      location.pathname === '/admin/' ||
      location.pathname === '/admin/dashboard' ||
      location.pathname === '/admin/dashboard/')

  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) => {
        const active = isActive || isDashboardActive
        return `group flex min-h-10 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[13.5px] transition-all duration-200 ${
          active
            ? 'text-white font-bold shadow-md border-transparent bg-primary'
            : 'border-transparent text-text-secondary/90 font-medium hover:bg-surface-secondary hover:text-text'
        }`
      }}
    >
      {({ isActive }) => {
        const active = isActive || isDashboardActive
        return (
          <>
            <Icon
              className={`h-4.5 w-4.5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                active ? 'text-white font-bold stroke-[2.2]' : 'text-text-secondary group-hover:text-text'
              }`}
            />
            <span className="truncate tracking-tight">{label}</span>
            {active ? <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-white shadow-sm"></span> : null}
          </>
        )
      }}
    </NavLink>
  )
}

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useContext(AuthContext)
  const [webTheme, setWebTheme] = useState({ webLogo: '', name: '' })

  const visibleNavigation = coreNavigation.filter((item) => hasPermission(user, item.permission))

  useEffect(() => {
    const loadWebTheme = () => {
      setWebTheme({
        webLogo: localStorage.getItem('web_webLogo') || localStorage.getItem('web_logo') || '',
        name: localStorage.getItem('web_name') || getCommunityFullName()
      })
    }

    loadWebTheme()
    window.addEventListener('storage', loadWebTheme)
    window.addEventListener('web-theme-updated', loadWebTheme)
    return () => {
      window.removeEventListener('storage', loadWebTheme)
      window.removeEventListener('web-theme-updated', loadWebTheme)
    }
  }, [])

  const handleLinkClick = () => {
    if (onClose) onClose()
  }

  return (
    <aside
      className={`fixed left-0 top-0 z-50 lg:z-30 flex h-screen w-64 flex-col justify-between border-r border-border bg-surface px-3 py-4 shadow-glass transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}
    >
      <div className="mb-4 flex shrink-0 items-center justify-between p-3 border-b border-border/50">
        <div className="flex items-center min-w-0">
          {webTheme.webLogo ? (
            <img
              src={assetUrl(webTheme.webLogo)}
              alt={webTheme.name || 'Logo'}
              className="h-10 w-auto max-w-[48px] object-contain shrink-0"
            />
          ) : (
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-extrabold text-sm shrink-0">
              KS
            </div>
          )}
          <div className="ml-3 min-w-0">
            <h1 className="text-sm font-bold text-text leading-tight truncate" title={webTheme.name}>
              {webTheme.name || 'Kshatriya Samaj'}
            </h1>
            <p className="text-xs text-text-secondary mt-0.5">Website CMS</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-text-secondary hover:text-text hover:bg-surface-secondary lg:hidden cursor-pointer"
          title="Close sidebar"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto px-1">
        {visibleNavigation.map((item) => (
          <LinkItem key={item.to} {...item} onClick={handleLinkClick} />
        ))}
      </nav>

      <div className="mt-5 flex shrink-0 items-center justify-center p-3 border-t border-border/50">
        <div className="text-center w-full px-2">
          <h2 className="font-bold text-xs tracking-tight text-text truncate">
            {webTheme.name || 'Shri Surat Kshatriya Samaj Trust'}
          </h2>
          <span className="text-[11px] font-medium text-text-secondary block mt-0.5">Admin Panel</span>
        </div>
      </div>
    </aside>
  )
}
