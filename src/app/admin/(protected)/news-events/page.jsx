import PermissionRoute from '../../../../components/PermissionRoute'
import NewsEvents from '../../../../views/NewsEvents'

export default function AdminNewsEventsPage() {
  return (
    <PermissionRoute permission="news-events.list">
      <NewsEvents />
    </PermissionRoute>
  )
}
