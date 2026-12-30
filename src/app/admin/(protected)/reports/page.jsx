import PermissionRoute from '../../../../components/PermissionRoute'
import ReportsAnalytics from '../../../../views/ReportsAnalytics'

export default function AdminReportsPage() {
  return (
    <PermissionRoute permission="reports.list">
      <ReportsAnalytics />
    </PermissionRoute>
  )
}
