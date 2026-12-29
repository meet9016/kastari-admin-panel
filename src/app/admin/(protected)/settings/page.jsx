import { Suspense } from 'react'
import PermissionRoute from '../../../../components/PermissionRoute'
import SettingsPage from '../../../../views/Settings'

export default function AdminSettingsPage() {
  return (
    <PermissionRoute permission="settings.edit">
      <Suspense fallback={null}>
        <SettingsPage />
      </Suspense>
    </PermissionRoute>
  )
}
