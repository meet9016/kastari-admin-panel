import PermissionRoute from '../../../../components/PermissionRoute'
import PollsManager from '../../../../views/PollsManager'

export default function AdminPollsPage() {
  return (
    <PermissionRoute permission="polls.list">
      <PollsManager />
    </PermissionRoute>
  )
}
