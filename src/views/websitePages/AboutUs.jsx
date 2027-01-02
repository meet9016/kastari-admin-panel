'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { useWebData } from '../../components/webComponents/WebLayout'
import AboutTrustSection from '../../components/webComponents/AboutTrustSection'

export default function AboutUs() {
  const { siteConfig = {}, aboutUs = null, loading = false } = useWebData() || {}
  const [activeIndex, setActiveIndex] = useState(0)

  const accentColor =
    siteConfig?.primaryColor && siteConfig.primaryColor !== '#1565C0'
      ? siteConfig.primaryColor
      : '#eaa68b'

  const heroSubtitle = aboutUs?.hero_subtitle || ''
  const heroTitle = aboutUs?.hero_title || 'About Us'
  const breadcrumbLabel = aboutUs?.hero_breadcrumb_label || heroTitle

  const showPrinciples =
    aboutUs?.show_principles !== undefined ? Boolean(aboutUs.show_principles) : true
  const principlesSubtitle = aboutUs?.principles_subtitle || ''
  const principlesTitle = aboutUs?.principles_title || ''

  const principles = useMemo(() => {
    const raw = Array.isArray(aboutUs?.principles) ? aboutUs.principles : []
    return raw
      .filter((p) => Number(p.status ?? 1) === 1 && p.title)
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
  }, [aboutUs])

  const safeActiveIndex = activeIndex < principles.length ? activeIndex : 0
  const activePrinciple = principles[safeActiveIndex]

  if (!loading && aboutUs && Number(aboutUs.status ?? 1) === 0) {
    return (
      <section className="py-24 bg-[#F8FAFC] text-center px-4">
        <div className="max-w-lg mx-auto">
          <h1 className="text-3xl text-[#363F4B] mb-3">Page Currently Unavailable</h1>
          <p className="text-[#414b5a] mb-6">
            This page is temporarily hidden by the administrator. Please check back soon.
          </p>
          <Link href="/" className="ks-btn-main" style={{ backgroundColor: accentColor }}>
            Back to Home
          </Link>
        </div>
      </section>
    )
  }

  return (
    <div className="w-full">
      {/* Page Hero / Breadcrumb Banner */}
      <section className="bg-white pt-16 pb-10 sm:pt-20 sm:pb-12 border-b border-slate-100">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 text-center">
          {heroSubtitle && (
            <div className="ks-subtitle mb-2" style={{ color: accentColor }}>
              {heroSubtitle}
            </div>
          )}
          <h1 className="text-4xl sm:text-5xl lg:text-[56px] leading-[1.15] text-[#363F4B] font-normal">
            {heroTitle}
          </h1>
          <ul className="mt-4 inline-flex items-center justify-center gap-2 text-[14px] text-[#414b5a]">
            <li>
              <Link href="/" className="hover:text-[#eaa68b] transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true" className="text-slate-400">
              <ChevronRight className="w-4 h-4" />
            </li>
            <li className="font-semibold text-[#363F4B]">{breadcrumbLabel || heroTitle}</li>
          </ul>
        </div>
      </section>

      {/* Main About Section + Animated Stats Counters */}
      {!loading && !aboutUs ? (
        <section className="py-16 bg-white">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
            <div className="rounded-2xl border border-dashed border-slate-200 bg-[#f8f9fb] p-12 text-center text-[#414b5a] text-[16px]">
              No About Us content has been added yet.
            </div>
          </div>
        </section>
      ) : (
        <AboutTrustSection aboutUs={aboutUs} siteConfig={siteConfig} />
      )}

      {/* Guiding Principles Tabs Section (Mission, Vision & Values) */}
      {showPrinciples && principles.length > 0 && (
        <section className="bg-[#f8f9fb] py-16 lg:py-24">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
            <div className="max-w-4xl">
              {principlesSubtitle && (
                <div className="ks-subtitle" style={{ color: accentColor }}>
                  {principlesSubtitle}
                </div>
              )}
              <h2 className="text-3xl sm:text-4xl lg:text-[44px] leading-[1.2] text-[#363F4B] mb-10">
                {principlesTitle}
              </h2>
            </div>

            <div className="w-full">
              {/* Tab Nav */}
              <div
                className="flex flex-wrap gap-3 sm:gap-8 border-b border-slate-200 pb-4 mb-8"
                role="tablist"
                aria-label={principlesTitle}
              >
                {principles.map((item, idx) => {
                  const isActive = idx === safeActiveIndex
                  return (
                    <button
                      key={item._id || `${item.title}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveIndex(idx)}
                      className={`relative pb-2 text-[17px] sm:text-[19px] font-medium transition-colors cursor-pointer ks-font-heading ${
                        isActive ? 'text-[#363F4B]' : 'text-slate-400 hover:text-[#363F4B]'
                      }`}
                    >
                      <span>{item.title}</span>
                      <span
                        className={`block h-[2px] mt-1.5 transition-all duration-300 ${
                          isActive ? 'w-full opacity-100' : 'w-0 opacity-0'
                        }`}
                        style={{ backgroundColor: accentColor }}
                      />
                    </button>
                  )
                })}
              </div>

              {/* Active Tab Content */}
              {activePrinciple && (
                <div
                  role="tabpanel"
                  className="bg-white rounded-[16px] border border-slate-100 shadow-xs p-7 sm:p-10 text-[16px] sm:text-[18px] leading-[1.85] text-[#414b5a] whitespace-pre-line transition-all duration-300"
                >
                  {activePrinciple.content}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
