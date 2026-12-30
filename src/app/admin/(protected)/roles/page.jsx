import PermissionRoute from '../../../../components/PermissionRoute'
import RolesAppSettings from '../../../../views/RolesAppSettings'

export default function AdminRolesPage() {
  return (
    <PermissionRoute permission="roles.list">
      <RolesAppSettings />
    </PermissionRoute>
  )
}
