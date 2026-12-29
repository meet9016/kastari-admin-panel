'use client'

import React, { useContext, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { AuthContext } from '../context/AuthContext'

export const isAdminUser = (user) => Boolean(
  user?.role === 'admin' ||
  user?.role === 'superadmin' ||
  user?.is_super_admin === true ||
  user?.is_committee === true ||
  (Array.isArray(user?.permissions) && user.permissions.length > 0)
)

export default function ProtectedRoute({ children }) {
  const { user, loading } = useContext(AuthContext)
  const router = useRouter()
  const pathname = usePathname() || '/admin/dashboard'

  useEffect(() => {
    if (loading) return
    if (!user || !isAdminUser(user)) {
      const target = pathname.startsWith('/admin') ? pathname : '/admin/dashboard'
      router.replace(`/admin/login?redirect=${encodeURIComponent(target)}`)
    }
  }, [user, loading, router, pathname])

  if (loading || !user || !isAdminUser(user)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-text-secondary animate-pulse">Redirecting to Admin Login...</div>
      </div>
    )
  }

  return children
}
