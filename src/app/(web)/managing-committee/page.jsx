import ManagementDirectory from '../../../components/webComponents/ManagementDirectory'

export const metadata = {
  title: 'Managing Committee - Shri Surat Kshatriya Samaj Trust',
  description: 'Managing Committee members of Shri Surat Kshatriya Samaj Trust.'
}

export default function ManagingCommitteePage() {
  return (
    <ManagementDirectory
      category="managing-committee"
      defaultSubtitle="Management"
      defaultTitle="Managing Committee"
    />
  )
}
