import ProtectedRoute from '../../../components/ProtectedRoute'
import Layout from '../../../components/Layout'

export default function AdminProtectedLayout({ children }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  )
}
