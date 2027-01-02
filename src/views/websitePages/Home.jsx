'use client'

import React from 'react'
import { useWebData } from '../../components/webComponents/WebLayout'
import Carousel from '../../components/webComponents/Carousel'
import ActivitiesSection from '../../components/webComponents/ActivitiesSection'
import AboutTrustSection from '../../components/webComponents/AboutTrustSection'
import NewsEventsSection from '../../components/webComponents/NewsEventsSection'
import CtaBannerSection from '../../components/webComponents/CtaBannerSection'

export default function Home() {
  const {
    siteConfig = {},
    banners = [],
    activities = [],
    newsEvents = [],
    aboutUs = null
  } = useWebData() || {}

  const hasAnySection =
    banners.length > 0 ||
    activities.length > 0 ||
    newsEvents.length > 0 ||
    Boolean(aboutUs) ||
    Boolean(siteConfig.cta_title || siteConfig.cta_description || siteConfig.cta_image || (Array.isArray(siteConfig.cta_images) && siteConfig.cta_images.length > 0))

  return (
    <div className="w-full">
      {banners.length > 0 && (
        <section id="home" className="w-full">
          <Carousel banners={banners} />
        </section>
      )}

      <ActivitiesSection activities={activities} siteConfig={siteConfig} />

      <AboutTrustSection aboutUs={aboutUs} siteConfig={siteConfig} />

      <NewsEventsSection newsEvents={newsEvents} siteConfig={siteConfig} />

      <CtaBannerSection siteConfig={siteConfig} />

      {!hasAnySection && (
        <section className="py-24 bg-[#F8FAFC] text-center px-4">
          <p className="text-[#414b5a] text-[16px]">No content has been added yet.</p>
        </section>
      )}
    </div>
  )
}
