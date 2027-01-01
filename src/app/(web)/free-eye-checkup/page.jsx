import ActivityGalleryView from '../../../components/webComponents/ActivityGalleryView'

export const metadata = {
  title: 'Free Eye Checkup - Shri Surat Kshatriya Samaj Trust',
  description: 'Free Eye Checkup camp gallery - Shri Surat Kshatriya Samaj Trust.'
}

export default function FreeEyeCheckupPage() {
  return (
    <ActivityGalleryView
      slug="free-eye-checkup"
      defaultSubtitle="Activities"
      defaultTitle="Free Eye Checkup"
    />
  )
}
