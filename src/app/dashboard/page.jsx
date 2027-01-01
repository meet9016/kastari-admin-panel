import { Suspense } from 'react'
import MemberPortal from '../../views/memberPortal/MemberPortal'

export default function MemberDashboardPage() {
  return (
    <Suspense fallback={null}>
      <MemberPortal />
    </Suspense>
  )
}
