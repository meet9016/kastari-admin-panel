import PermissionRoute from '../../../../components/PermissionRoute'
import MembersManager from '../../../../views/MembersManager'

export default function AdminMembersPage() {
  return (
    <PermissionRoute permission="members.list">
      <MembersManager />
    </PermissionRoute>
  )
}
