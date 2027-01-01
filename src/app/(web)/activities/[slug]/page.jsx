import ActivityGalleryView from '../../../../components/webComponents/ActivityGalleryView'

export default async function DynamicActivityGalleryPage({ params }) {
  const { slug } = await params
  return <ActivityGalleryView slug={slug} defaultSubtitle="Activities" defaultTitle={slug} />
}
