import PermissionRoute from '../../../../components/PermissionRoute'
import Dashboard from '../../../../views/Dashboard'

export default function AdminDashboardPage() {
  return (
    <PermissionRoute permission="dashboard.view">
      <Dashboard />
    </PermissionRoute>
  )
}
