import PermissionRoute from '../../../../components/PermissionRoute'
import FamilyMatrimonialManager from '../../../../views/FamilyMatrimonialManager'

export default function AdminFamilyMatrimonialPage() {
  return (
    <PermissionRoute permission="family-matrimonial.list">
      <FamilyMatrimonialManager />
    </PermissionRoute>
  )
}
