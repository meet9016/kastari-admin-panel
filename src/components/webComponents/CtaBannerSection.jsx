'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Phone } from 'lucide-react'
import { assetUrl } from '../../lib/api'

export default function CtaBannerSection({ siteConfig = {} }) {
  const title = siteConfig.cta_title || ''
  const description = siteConfig.cta_description || ''
  const ctaLabel = siteConfig.cta_label || ''
  const ctaLink = siteConfig.cta_link && siteConfig.cta_link !== '#' ? siteConfig.cta_link : '/book-wadi'
  const isExternalCta = /^https?:\/\//i.test(ctaLink)
  const phone = siteConfig.cta_phone || siteConfig.phone || ''

  const bgImages = useMemo(() => {
    const list = Array.isArray(siteConfig.cta_images) ? siteConfig.cta_images.filter(Boolean) : []
    if (list.length > 0) return list.map((img) => assetUrl(img)).filter(Boolean)
    if (siteConfig.cta_image) {
      const single = assetUrl(siteConfig.cta_image)
      return single ? [single] : []
    }
    return []
  }, [siteConfig.cta_images, siteConfig.cta_image])

  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    if (currentIndex >= bgImages.length) {
      setCurrentIndex(0)
    }
  }, [bgImages.length, currentIndex])

  if (!title && !description && bgImages.length === 0) return null

  const hasMultiple = bgImages.length > 1
  const goPrev = () => setCurrentIndex((prev) => (prev - 1 + bgImages.length) % bgImages.length)
  const goNext = () => setCurrentIndex((prev) => (prev + 1) % bgImages.length)

  return (
    <section className="group relative overflow-hidden bg-[#363F4B] text-white min-h-[340px] flex items-center">
      {/* Multiple Dynamic Background Images with Crossfade */}
      {bgImages.map((src, idx) => (
        <img
          key={`${src}-${idx}`}
          src={src}
          alt={title || `Venue background ${idx + 1}`}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ease-in-out ${
            idx === currentIndex ? 'opacity-100 z-0' : 'opacity-0 z-0'
          }`}
          draggable={false}
        />
      ))}

      {/* Subtle Dark Overlay for Text Readability */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, rgba(54, 63, 75, 0.78) 0%, rgba(54, 63, 75, 0.58) 55%, rgba(54, 63, 75, 0.42) 100%)'
        }}
      />

      {/* Hover Carousel Arrows */}
      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous background image"
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/45 hover:bg-[#eaa68b] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-lg cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next background image"
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/45 hover:bg-[#eaa68b] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-lg cursor-pointer"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Hover Indicator Dots */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {bgImages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Show image ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === currentIndex
                    ? 'w-7 bg-[#eaa68b]'
                    : 'w-2.5 bg-white/60 hover:bg-white'
                }`}
              />
            ))}
          </div>
        </>
      )}

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 py-16 lg:py-20">
            {title && (
              <h2 className="text-3xl sm:text-4xl lg:text-[46px] leading-[1.18] text-white mb-5 font-normal">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-[16px] leading-[30px] text-white/90 mb-7">
                {description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-6">
              {ctaLabel && (isExternalCta ? (
                <a
                  href={ctaLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ks-btn-main"
                >
                  {ctaLabel}
                </a>
              ) : (
                <Link
                  href={ctaLink}
                  className="ks-btn-main"
                >
                  {ctaLabel}
                </Link>
              ))}
              {phone && (
                <a href={`tel:${phone}`} className="flex items-center gap-3 text-white hover:text-[#eaa68b] transition-colors">
                  <Phone className="w-6 h-6" />
                  <span className="text-[20px] font-semibold">
                    {phone}
                  </span>
                </a>
              )}
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 hidden lg:block" />
        </div>
      </div>
    </section>
  )
}
