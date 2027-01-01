import PermissionRoute from '../../../../components/PermissionRoute'
import NotificationsManager from '../../../../views/NotificationsManager'

export default function AdminNotificationsPage() {
  return (
    <PermissionRoute permission="notifications.list">
      <NotificationsManager />
    </PermissionRoute>
  )
}
