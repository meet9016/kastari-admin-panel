import ActivityGalleryView from '../../../components/webComponents/ActivityGalleryView'

export const metadata = {
  title: 'Digital X-Ray Machine - Shri Surat Kshatriya Samaj Trust',
  description: 'Digital X-Ray Machine facility gallery - Shri Surat Kshatriya Samaj Trust.'
}

export default function DigitalXRayMachinePage() {
  return (
    <ActivityGalleryView
      slug="digital-x-ray-machine"
      defaultSubtitle="Activities"
      defaultTitle="Digital X-Ray Machine"
    />
  )
}
