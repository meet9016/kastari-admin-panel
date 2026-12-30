'use client'

import React, { useContext, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { AuthContext } from '../context/AuthContext'
import { coreNavigation } from '../config/navigation'
import { hasPermission } from '../lib/permissions'
import { getCommunityFullName, assetUrl } from '../lib/api'

const isRouteMatch = (pathname, currentSearch, to, end) => {
  const [toPath, toQuery] = String(to || '').split('?')
  const isDashboardActive =
    (toPath === '/admin' || toPath === '/admin/dashboard') &&
    (pathname === '/admin' ||
      pathname === '/admin/' ||
      pathname === '/admin/dashboard' ||
      pathname === '/admin/dashboard/')

  if (isDashboardActive) return true

  if (toQuery) {
    if (pathname !== toPath) return false
    const targetParams = new URLSearchParams(toQuery)
    const activeParams = new URLSearchParams(currentSearch || '')
    const targetTab = targetParams.get('tab')
    const activeTab = activeParams.get('tab') || (toPath === '/admin/master' ? 'countries' : '')
    return targetTab ? activeTab === targetTab : false
  }

  return end ? pathname === toPath : pathname === toPath || pathname.startsWith(`${toPath}/`)
}

const LinkItem = ({ to, icon: Icon, label, end, onClick, nested = false, currentSearch = '' }) => {
  const pathname = usePathname() || ''
  const active = isRouteMatch(pathname, currentSearch, to, end)

  return (
    <Link
      href={to}
      onClick={() => {
        if (to.includes('?tab=') && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sidebar-query-changed', { detail: `?${to.split('?')[1]}` }))
        }
        if (onClick) onClick()
      }}
      className={`group flex w-full items-center gap-3 rounded-xl border transition-all duration-200 ${
        nested ? 'min-h-9 px-3 py-2 text-[13px]' : 'min-h-10 px-3.5 py-2.5 text-[13.5px]'
      } ${
        active
          ? 'text-white font-bold shadow-md border-transparent bg-primary'
          : 'border-transparent text-text-secondary/90 font-medium hover:bg-surface-secondary hover:text-text'
      }`}
    >
      <Icon
        className={`${nested ? 'h-4 w-4' : 'h-4.5 w-4.5'} shrink-0 transition-transform duration-200 group-hover:scale-110 ${
          active ? 'text-white font-bold stroke-[2.2]' : 'text-text-secondary group-hover:text-text'
        }`}
      />
      <span className="truncate tracking-tight">{label}</span>
      {active ? <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-white shadow-sm"></span> : null}
    </Link>
  )
}

const GroupItem = ({ item, onLinkClick, currentSearch = '' }) => {
  const pathname = usePathname() || ''
  const hasActiveChild = item.children.some((child) => isRouteMatch(pathname, currentSearch, child.to, child.end))
  const [open, setOpen] = useState(hasActiveChild)

  useEffect(() => {
    if (hasActiveChild) setOpen(true)
  }, [hasActiveChild])

  const Icon = item.icon

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`group flex min-h-10 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[13.5px] transition-all duration-200 cursor-pointer ${
          hasActiveChild
            ? 'border-primary/25 bg-primary/10 text-primary font-bold'
            : 'border-transparent text-text-secondary/90 font-medium hover:bg-surface-secondary hover:text-text'
        }`}
      >
        <Icon
          className={`h-4.5 w-4.5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
            hasActiveChild ? 'text-primary stroke-[2.2]' : 'text-text-secondary group-hover:text-text'
          }`}
        />
        <span className="truncate tracking-tight">{item.label}</span>
        {open ? (
          <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-75" />
        ) : (
          <ChevronRight className="ml-auto h-4 w-4 shrink-0 opacity-75" />
        )}
      </button>

      {open && (
        <div className="ml-3 pl-2.5 border-l border-border/80 space-y-1">
          {item.children.map((child) => (
            <LinkItem key={child.to} {...child} nested currentSearch={currentSearch} onClick={onLinkClick} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useContext(AuthContext)
  const pathname = usePathname() || ''
  const [currentSearch, setCurrentSearch] = useState('')
  const [webTheme, setWebTheme] = useState({ webLogo: '', name: '' })

  useEffect(() => {
    if (typeof window === 'undefined') return
    setCurrentSearch(window.location.search || '')
    const handleQuery = (e) => {
      setCurrentSearch(e?.detail || window.location.search || '')
    }
    window.addEventListener('sidebar-query-changed', handleQuery)
    window.addEventListener('popstate', handleQuery)
    return () => {
      window.removeEventListener('sidebar-query-changed', handleQuery)
      window.removeEventListener('popstate', handleQuery)
    }
  }, [pathname])

  const visibleNavigation = coreNavigation.reduce((acc, item) => {
    if (Array.isArray(item.children)) {
      const allowedChildren = item.children.filter((child) => hasPermission(user, child.permission))
      if (allowedChildren.length > 0) {
        acc.push({ ...item, children: allowedChildren })
      }
    } else if (hasPermission(user, item.permission)) {
      acc.push(item)
    }
    return acc
  }, [])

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
        {visibleNavigation.map((item) =>
          Array.isArray(item.children) ? (
            <GroupItem key={item.key || item.label} item={item} currentSearch={currentSearch} onLinkClick={handleLinkClick} />
          ) : (
            <LinkItem key={item.to} {...item} currentSearch={currentSearch} onClick={handleLinkClick} />
          )
        )}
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
