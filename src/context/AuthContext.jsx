'use client'

import React, { createContext, useState, useCallback, useEffect } from 'react'
import { API_BASE, getCommunityFullName } from '../lib/api'
import { AUTH_ENDPOINTS } from '../utils/endpoints'
import { faviconImg } from '../assets/kshatriya'

export const AuthContext = createContext()

const WEB_THEME_KEYS = [
  'backgroundColor', 'borderColor', 'buttonColor', 'fontColor',
  'gradientEnd', 'gradientStart', 'primaryColor', 'secondaryColor', 'textColor',
  'name', 'webLogo', 'favicon', 'address', 'timing', 'phone', 'email',
  'facebook', 'instagram', 'youtube', 'twitter', 'whatsapp',
  'cta_label', 'cta_link',
  'activities_subtitle', 'activities_title',
  'news_subtitle', 'news_title', 'news_more_label', 'news_more_link',
  'copyright_text'
]

const storeWebTheme = (themeData) => {
  if (!themeData) return
  WEB_THEME_KEYS.forEach((key) => {
    const value = themeData[key]
    const storageKey = `web_${key}`
    if (value === undefined || value === null || value === '') {
      localStorage.removeItem(storageKey)
    } else if (Array.isArray(value)) {
      localStorage.setItem(storageKey, JSON.stringify(value))
    } else {
      localStorage.setItem(storageKey, String(value))
    }
  })
}

const fetchWebTheme = async () => {
  try {
    const response = await fetch(`${API_BASE}/api/get_app_theme`)
    if (!response.ok) return
    const json = await response.json()
    const themeData = json.data || json
    if (themeData) {
      storeWebTheme(themeData)
      window.dispatchEvent(new Event('web-theme-updated'))
      window.dispatchEvent(new Event('storage'))
    }
  } catch (err) {
    console.error('Failed to fetch web theme:', err.message)
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [webTheme, setWebTheme] = useState({
    webLogo: '',
    name: ''
  })

  const refreshTheme = useCallback(() => {
    if (typeof window === 'undefined') return
    const rawFavicon = localStorage.getItem('web_favicon') || ''
    const webLogo = localStorage.getItem('web_webLogo') || ''
    const name = localStorage.getItem('web_name') || ''

    setWebTheme({ webLogo, name, favicon: rawFavicon })

    const siteName = getCommunityFullName() || name || 'Shri Surat Kshatriya Samaj Trust'
    document.title = siteName

    const fullFaviconUrl = rawFavicon
      ? (/^https?:\/\//i.test(rawFavicon)
          ? rawFavicon
          : `${API_BASE}${rawFavicon.startsWith('/') ? rawFavicon : `/${rawFavicon}`}`)
      : faviconImg

    let link = document.querySelector("link[rel~='icon']")
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.href = fullFaviconUrl
  }, [])

  useEffect(() => {
    const init = async () => {
      const stored = localStorage.getItem('auth_token')
      const storedUser = localStorage.getItem('auth_user')
      if (stored) {
        setToken(stored)
        setUser(storedUser ? JSON.parse(storedUser) : null)
        try {
          const profileRes = await fetch(`${API_BASE}/api${AUTH_ENDPOINTS.ME}`, {
            headers: { Authorization: `Bearer ${stored}` }
          })
          if (profileRes.ok) {
            const pJson = await profileRes.json()
            const freshUser = pJson.data || pJson.user || pJson
            if (freshUser && freshUser.id) {
              setUser(freshUser)
              localStorage.setItem('auth_user', JSON.stringify(freshUser))
            }
          } else if (profileRes.status === 401) {
            localStorage.removeItem('auth_token')
            localStorage.removeItem('auth_user')
            setToken(null)
            setUser(null)
          }
        } catch (_) {}
      }

      await fetchWebTheme()
      refreshTheme()
      setLoading(false)
    }

    const handleFocus = async () => {
      const currentToken = localStorage.getItem('auth_token')
      if (!currentToken) return
      try {
        const res = await fetch(`${API_BASE}/api${AUTH_ENDPOINTS.ME}`, {
          headers: { Authorization: `Bearer ${currentToken}` }
        })
        if (res.status === 401) {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('auth_user')
          setToken(null)
          setUser(null)
          if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/admin/login')) {
            window.location.href = window.location.pathname.startsWith('/admin') ? '/admin/login' : '/login'
          }
        }
      } catch (_) {}
    }

    init()
    window.addEventListener('storage', refreshTheme)
    window.addEventListener('web-theme-updated', refreshTheme)
    window.addEventListener('focus', handleFocus)
    return () => {
      window.removeEventListener('storage', refreshTheme)
      window.removeEventListener('web-theme-updated', refreshTheme)
      window.removeEventListener('focus', handleFocus)
    }
  }, [refreshTheme])

  const persistAuthSession = useCallback(async (payload) => {
    const { token: receivedToken, user: receivedUser } = payload || {}
    if (!receivedToken || !receivedUser) {
      throw new Error('Invalid authentication response from server')
    }

    localStorage.setItem('auth_token', receivedToken)
    localStorage.setItem('auth_user', JSON.stringify(receivedUser))
    setToken(receivedToken)
    setUser(receivedUser)

    await fetchWebTheme()
    refreshTheme()
    return { token: receivedToken, user: receivedUser }
  }, [refreshTheme])

  const login = useCallback(async (email, password) => {
    const res = await fetch(`${API_BASE}/api${AUTH_ENDPOINTS.LOGIN}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })

    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      const err = new Error(json.message || 'Login failed')
      err.pendingApproval = Boolean(json.data?.pending_approval)
      err.registrationStatus = json.data?.registration_status || ''
      throw err
    }

    return persistAuthSession(json.data || json)
  }, [persistAuthSession])

  const register = useCallback(async ({ full_name, email, mobile_number, password, confirm_password }) => {
    const res = await fetch(`${API_BASE}/api${AUTH_ENDPOINTS.REGISTER}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ full_name, email, mobile_number, password, confirm_password })
    })

    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(json.message || 'Registration failed')
    }

    const payload = json.data || json
    if (payload?.pending_approval || !payload?.token) {
      return {
        pending_approval: true,
        registration_status: payload?.registration_status || 'pending_review',
        message: json.message || 'Your registration request has been sent. Please wait for admin approval.',
        user: payload?.user || null
      }
    }

    return persistAuthSession(payload)
  }, [persistAuthSession])

  const forgotPassword = useCallback(async ({ email, mobile_number, new_password, confirm_password }) => {
    const res = await fetch(`${API_BASE}/api${AUTH_ENDPOINTS.FORGOT_PASSWORD}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, mobile_number, new_password, confirm_password })
    })

    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(json.message || 'Failed to reset password')
    }

    return json
  }, [])

  const updateSessionUser = useCallback((partial = {}) => {
    setUser((prev) => {
      if (!prev) return prev
      const next = { ...prev, ...partial }
      try {
        localStorage.setItem('auth_user', JSON.stringify(next))
      } catch (_) {}
      return next
    })
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    refreshTheme()
  }, [refreshTheme])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        forgotPassword,
        updateSessionUser,
        logout,
        webTheme,
        refreshTheme
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
