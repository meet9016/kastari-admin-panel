import { Suspense } from 'react'
import PermissionRoute from '../../../../components/PermissionRoute'
import MasterManager from '../../../../views/MasterManager'

export default function AdminMasterPage() {
  return (
    <PermissionRoute permission="master.list">
      <Suspense fallback={null}>
        <MasterManager />
      </Suspense>
    </PermissionRoute>
  )
}
