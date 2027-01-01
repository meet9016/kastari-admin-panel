const legacyPermissionFor = (permission) => {
  const legacyMap = {
    'navbar.': 'navbar.manage',
    'about-us.': 'about-us.manage',
    'management.': 'management.manage',
    'banners.': 'banners.manage',
    'activities.': 'activities.manage',
    'news-events.': 'news-events.manage',
    'bookings.': 'bookings.manage',
    'settings.': 'settings.manage'
  }
  return Object.entries(legacyMap).find(([prefix]) => permission.startsWith(prefix))?.[1] || permission
}

export const hasPermission = (user, permission) => {
  if (!permission) return true

  const hasAssignedRole = Boolean(user?.role_id)
  const isFullAdmin =
    user?.role === 'superadmin' ||
    user?.is_super_admin === true ||
    (!hasAssignedRole && (
      user?.role === 'admin' ||
      user?.committee_role === 'President' ||
      user?.committee_role === 'Admin' ||
      user?.is_committee === true
    ))

  if (isFullAdmin) {
    return true
  }

  const userPermissions = Array.isArray(user?.permissions)
    ? user.permissions
    : (Array.isArray(user?.role_id?.permissions) ? user.role_id.permissions : [])

  if (userPermissions.length === 0) return false

  const required = Array.isArray(permission) ? permission : [permission]
  return required.some((item) => userPermissions.includes(item) || userPermissions.includes(legacyPermissionFor(item)))
}
