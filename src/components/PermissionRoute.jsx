'use client'

import React, { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import { hasPermission } from '../lib/permissions'

export default function PermissionRoute({ permission, children }) {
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
