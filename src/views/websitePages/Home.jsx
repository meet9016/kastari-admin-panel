import React from 'react'
import { useOutletContext } from 'react-router-dom'
import Carousel from '../../components/webComponents/Carousel'
import FeatureHighlights from '../../components/webComponents/FeatureHighlights'
import ActivitiesSection from '../../components/webComponents/ActivitiesSection'
import AboutTrustSection from '../../components/webComponents/AboutTrustSection'
import NewsEventsSection from '../../components/webComponents/NewsEventsSection'
import CtaBannerSection from '../../components/webComponents/CtaBannerSection'

export default function Home() {
  const {
    siteConfig = {},
    banners = [],
    activities = [],
    newsEvents = []
  } = useOutletContext() || {}

  return (
    <div className="w-full">
      <section id="home" className="w-full">
        <Carousel banners={banners} />
      </section>

      <FeatureHighlights />

      <ActivitiesSection activities={activities} siteConfig={siteConfig} />

      <AboutTrustSection />

      <NewsEventsSection newsEvents={newsEvents} siteConfig={siteConfig} />

      <CtaBannerSection siteConfig={siteConfig} />
    </div>
  )
}
