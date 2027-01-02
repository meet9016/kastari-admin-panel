'use client'

import React, { useEffect } from 'react'
import { AuthProvider } from '../context/AuthContext'
import { ThemeProvider } from '../context/ThemeContext'
import { activeTheme, applyTheme } from '../theme/theme'
import ReactToaster from './ReactToaster'
import ConfirmDialog from './ConfirmDialog'
import GlobalLoaderOverlay from './common/GlobalLoaderOverlay'

export default function AppProviders({ children }) {
  useEffect(() => {
    applyTheme(activeTheme)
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
