import ActivityGalleryView from '../../../components/webComponents/ActivityGalleryView'

export const metadata = {
  title: 'Samuh Lagan - Shri Surat Kshatriya Samaj Trust',
  description: 'Samuh Lagan photo gallery - Shri Surat Kshatriya Samaj Trust.'
}

export default function SamuhLaganPage() {
  return (
    <ActivityGalleryView
      slug="samuh-lagan"
      defaultSubtitle="Activities"
      defaultTitle="Samuh Lagan"
    />
  )
}
