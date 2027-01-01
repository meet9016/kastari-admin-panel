import PermissionRoute from '../../../../components/PermissionRoute'
import ContactUsManager from '../../../../views/ContactUsManager'

export default function AdminContactUsPage() {
  return (
    <PermissionRoute permission="settings.edit">
      <ContactUsManager />
    </PermissionRoute>
  )
}
