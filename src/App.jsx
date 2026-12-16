import React, { Suspense, lazy, useContext } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthContext, AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import NavbarManager from './pages/NavbarManager'
import Banners from './pages/Banners'
import Activities from './pages/Activities'
import NewsEvents from './pages/NewsEvents'
import WadiBookings from './pages/WadiBookings'
import Settings from './pages/Settings'
import { hasPermission } from './lib/permissions'
import { activeTheme, applyTheme } from './theme/theme'
import { ThemeProvider } from './context/ThemeContext'

import Home from './pages/websitePages/Home'
import WadiBooking from './pages/websitePages/WadiBooking'
import WebLayout from './components/webComponents/WebLayout'

const ReactToaster = lazy(() => import('./components/ReactToaster'))
const ConfirmDialog = lazy(() => import('./components/ConfirmDialog'))

applyTheme(activeTheme)

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Suspense fallback={null}>
          <ReactToaster />
          <ConfirmDialog />
        </Suspense>
        <Routes>
          <Route element={<WebLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/book-wadi" element={<WadiBooking />} />
            <Route path="/dashboard" element={<WadiBooking />} />
          </Route>

          <Route path="/login" element={<Login initialMode="login" />} />
          <Route path="/register" element={<Login initialMode="register" />} />

          <Route
            path="/admin/*"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<PermissionRoute permission="dashboard.view"><Dashboard /></PermissionRoute>} />
            <Route path="navbar" element={<PermissionRoute permission="navbar.list"><NavbarManager /></PermissionRoute>} />
            <Route path="banners" element={<PermissionRoute permission="banners.list"><Banners /></PermissionRoute>} />
            <Route path="activities" element={<PermissionRoute permission="activities.list"><Activities /></PermissionRoute>} />
            <Route path="news-events" element={<PermissionRoute permission="news-events.list"><NewsEvents /></PermissionRoute>} />
            <Route path="bookings" element={<PermissionRoute permission="bookings.list"><WadiBookings /></PermissionRoute>} />
            <Route path="settings" element={<PermissionRoute permission="settings.edit"><Settings /></PermissionRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  )
}

function PermissionRoute({ permission, children }) {
  const { user } = useContext(AuthContext)

  if (!hasPermission(user, permission)) {
    return (
      <div className="rounded-2xl border border-error-border bg-error-bg p-6 text-sm text-error-text">
        You do not have permission to access this page.
      </div>
    )
  }

  return children
}
