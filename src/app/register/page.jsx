import { Suspense } from 'react'
import Login from '../../views/Login'

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <Login initialMode="register" />
    </Suspense>
  )
}
