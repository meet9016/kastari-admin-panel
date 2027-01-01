import PermissionRoute from '../../../../components/PermissionRoute'
import AboutUsManager from '../../../../views/AboutUsManager'

export default function AdminAboutUsPage() {
  return (
    <PermissionRoute permission="about-us.list">
      <AboutUsManager />
    </PermissionRoute>
  )
}
