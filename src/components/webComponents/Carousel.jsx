'use client'

import React, { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { assetUrl } from '../../lib/api'
import { slider1, slider2, slider3, slider4, slider5 } from '../../assets/kshatriya'

const DEFAULT_BANNERS = [
  { id: 'def-1', image: slider1, title: 'Kshatriya Samaj Singapuri Wadi', isLocalAsset: true },
  { id: 'def-2', image: slider2, title: 'Kshatriya Samaj Garden Area', isLocalAsset: true },
  { id: 'def-3', image: slider3, title: 'Community Eye Screening Camp', isLocalAsset: true },
  { id: 'def-4', image: slider4, title: 'Award Ceremony Certificate Presentation', isLocalAsset: true },
  { id: 'def-5', image: slider5, title: 'Health Care Center Facade', isLocalAsset: true }
]

export default function Carousel({
  banners = [],
  autoplay = true,
  autoplayInterval = 5000
}) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [touchStart, setTouchStart] = useState(0)

  const dbSlides = Array.isArray(banners) ? banners.filter((b) => b && b.image) : []
  const slides = dbSlides.length > 0 ? dbSlides : DEFAULT_BANNERS

  useEffect(() => {
    setCurrentIndex(0)
  }, [slides.length])

  useEffect(() => {
    if (!autoplay || slides.length <= 1) return
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length)
    }, autoplayInterval)
    return () => clearInterval(timer)
  }, [autoplay, autoplayInterval, slides.length])

  const nextSlide = () => setCurrentIndex((prev) => (prev + 1) % slides.length)
  const prevSlide = () => setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length)

  return (
    <div
      className="relative w-full overflow-hidden group bg-slate-100"
      onTouchStart={(e) => setTouchStart(e.targetTouches[0].clientX)}
      onTouchEnd={(e) => {
        const diff = touchStart - e.changedTouches[0].clientX
        if (Math.abs(diff) > 50) diff > 0 ? nextSlide() : prevSlide()
      }}
    >
      <div className="relative w-full aspect-[16/7] sm:aspect-[1920/760] max-h-[720px]">
        {slides.map((banner, index) => {
          const isActive = index === currentIndex
          const imgSrc = banner.isLocalAsset ? banner.image : assetUrl(banner.image)

          const slideInner = (
            <div className="relative w-full h-full">
              <img
                src={imgSrc}
                alt={banner.title || `Slide ${index + 1}`}
                className="w-full h-full object-cover object-center"
                draggable={false}
              />
              {banner.subtitle && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-6 sm:p-10 text-white">
                  <div className="max-w-[1240px] mx-auto">
                    {banner.title && <h2 className="text-xl sm:text-3xl font-bold">{banner.title}</h2>}
                    <p className="mt-1 text-sm sm:text-base text-white/90 max-w-2xl">{banner.subtitle}</p>
                  </div>
                </div>
              )}
            </div>
          )

          return (
            <div
              key={banner.id || index}
              className="absolute inset-0 w-full h-full transition-opacity duration-700"
              style={{
                opacity: isActive ? 1 : 0,
                zIndex: isActive ? 10 : 0,
                pointerEvents: isActive ? 'auto' : 'none'
              }}
            >
              {banner.link ? (
                <a href={banner.link} className="block w-full h-full">
                  {slideInner}
                </a>
              ) : (
                slideInner
              )}
            </div>
          )
        })}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous"
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center transition-all"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next"
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center transition-all"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}
    </div>
  )
}
