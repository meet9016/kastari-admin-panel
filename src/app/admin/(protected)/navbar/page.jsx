import PermissionRoute from '../../../../components/PermissionRoute'
import NavbarManager from '../../../../views/NavbarManager'

export default function AdminNavbarPage() {
  return (
    <PermissionRoute permission="navbar.list">
      <NavbarManager />
    </PermissionRoute>
  )
}
