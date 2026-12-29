import PermissionRoute from '../../../../components/PermissionRoute'
import ManagementManager from '../../../../views/ManagementManager'

export default function AdminManagementPage() {
  return (
    <PermissionRoute permission="management.list">
      <ManagementManager />
    </PermissionRoute>
  )
}
