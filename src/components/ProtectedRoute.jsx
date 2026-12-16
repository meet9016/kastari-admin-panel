import React, { useContext } from 'react'
import { Navigate } from 'react-router-dom'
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-text-secondary animate-pulse">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!isAdminUser(user)) {
    return <Navigate to="/" replace />
  }

  return children
}
