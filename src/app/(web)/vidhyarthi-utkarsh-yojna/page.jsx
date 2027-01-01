import ActivityGalleryView from '../../../components/webComponents/ActivityGalleryView'

export const metadata = {
  title: 'Vidhyarthi Utkarsh Yojna - Shri Surat Kshatriya Samaj Trust',
  description: 'Vidhyarthi Utkarsh Yojna gallery - Shri Surat Kshatriya Samaj Trust.'
}

export default function VidhyarthiUtkarshYojnaPage() {
  return (
    <ActivityGalleryView
      slug="vidhyarthi-utkarsh-yojna"
      defaultSubtitle="Activities"
      defaultTitle="Vidhyarthi Utkarsh Yojna"
    />
  )
}
