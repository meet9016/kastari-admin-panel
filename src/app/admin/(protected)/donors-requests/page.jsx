import PermissionRoute from '../../../../components/PermissionRoute'
import DonorsRequestsManager from '../../../../views/DonorsRequestsManager'

export default function AdminDonorsRequestsPage() {
  return (
    <PermissionRoute permission="donors-requests.list">
      <DonorsRequestsManager />
    </PermissionRoute>
  )
}
