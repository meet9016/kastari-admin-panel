'use client'

import React, { useEffect } from 'react'
import { AuthProvider } from '../context/AuthContext'
import { ThemeProvider } from '../context/ThemeContext'
import { activeTheme, applyTheme } from '../theme/theme'
import ReactToaster from './ReactToaster'
import ConfirmDialog from './ConfirmDialog'
import GlobalLoaderOverlay from './common/GlobalLoaderOverlay'
import { faviconImg } from '../assets/kshatriya'

export default function AppProviders({ children }) {
  useEffect(() => {
    applyTheme(activeTheme)
    if (faviconImg && typeof window !== 'undefined') {
      const preload = new window.Image()
      preload.src = faviconImg
    }
  }, [])

  return (
    <ThemeProvider>
      <AuthProvider>
        <ReactToaster />
        <ConfirmDialog />
        <GlobalLoaderOverlay />
        {children}
      </AuthProvider>
    </ThemeProvider>
  )
}
