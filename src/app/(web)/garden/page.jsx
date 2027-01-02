import ActivityGalleryView from '../../../components/webComponents/ActivityGalleryView'

export const metadata = {
  title: 'Garden - Shri Surat Kshatriya Samaj Trust',
  description: 'Garden photo gallery - Shri Surat Kshatriya Samaj Trust.'
}

export default function GardenPage() {
  return (
    <ActivityGalleryView
      slug="garden"
      defaultSubtitle="Activities"
      defaultTitle="Garden"
    />
  )
}
