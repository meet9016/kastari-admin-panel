import PermissionRoute from '../../../../components/PermissionRoute'
import ActivitiesTabs from '../../../../views/ActivitiesTabs'

export default function AdminActivitiesPage() {
  return (
    <PermissionRoute permission="activities.list">
      <ActivitiesTabs />
    </PermissionRoute>
  )
}
