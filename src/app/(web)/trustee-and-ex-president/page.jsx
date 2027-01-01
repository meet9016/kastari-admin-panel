import ManagementDirectory from '../../../components/webComponents/ManagementDirectory'

export const metadata = {
  title: 'Trustee & EX-President - Shri Surat Kshatriya Samaj Trust',
  description: 'Trustees and Ex-Presidents of Shri Surat Kshatriya Samaj Trust.'
}

export default function TrusteeAndExPresidentPage() {
  return (
    <ManagementDirectory
      category="trustee-and-ex-president"
      defaultSubtitle="Management"
      defaultTitle="Trustee & EX-President"
    />
  )
}
