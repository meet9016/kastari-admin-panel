import { Suspense } from 'react'
import WadiBooking from '../../../views/websitePages/WadiBooking'

export default function PublicDashboardPage() {
  return (
    <Suspense fallback={null}>
      <WadiBooking />
    </Suspense>
  )
}
