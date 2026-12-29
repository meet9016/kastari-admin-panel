import PermissionRoute from '../../../../components/PermissionRoute'
import WadiBookings from '../../../../views/WadiBookings'

export default function AdminBookingsPage() {
  return (
    <PermissionRoute permission="bookings.list">
      <WadiBookings />
    </PermissionRoute>
  )
}
