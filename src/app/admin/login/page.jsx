import { Suspense } from 'react'
import Login from '../../../views/Login'

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <Login initialMode="login" adminOnly />
    </Suspense>
  )
}
