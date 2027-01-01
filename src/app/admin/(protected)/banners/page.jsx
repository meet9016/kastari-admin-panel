import PermissionRoute from '../../../../components/PermissionRoute'
import Banners from '../../../../views/Banners'

export default function AdminBannersPage() {
  return (
    <PermissionRoute permission="banners.list">
      <Banners />
    </PermissionRoute>
  )
}
