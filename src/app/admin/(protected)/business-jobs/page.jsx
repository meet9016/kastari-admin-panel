import PermissionRoute from '../../../../components/PermissionRoute'
import BusinessJobsManager from '../../../../views/BusinessJobsManager'

export default function AdminBusinessJobsPage() {
  return (
    <PermissionRoute permission="business-jobs.list">
      <BusinessJobsManager />
    </PermissionRoute>
  )
}
