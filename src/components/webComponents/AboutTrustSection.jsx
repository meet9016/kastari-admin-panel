'use client'

import React, { useEffect, useRef, useState } from 'react'
import { patternD3 } from '../../assets/kshatriya'
import { assetUrl } from '../../lib/api'

function AnimatedCounter({ target }) {
  const safeTarget = Number.isFinite(Number(target)) ? Number(target) : 0
  const [value, setValue] = useState(0)
  const ref = useRef(null)
  const started = useRef(false)

  useEffect(() => {
    started.current = false
    const el = ref.current
    if (!el) return

    const animate = () => {
      const duration = 1800
      const startTime = performance.now()
      const tick = (now) => {
        const progress = Math.min((now - startTime) / duration, 1)
        const eased = 1 - Math.pow(1 - progress, 3)
        setValue(Math.floor(eased * safeTarget))
        if (progress < 1) requestAnimationFrame(tick)
        else setValue(safeTarget)
      }
      requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started.current) {
          started.current = true
          animate()
        }
      },
      { threshold: 0.2 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [safeTarget])

  return <span ref={ref}>{value}</span>
}

export default function AboutTrustSection({ aboutUs = null, siteConfig = {} }) {
  if (!aboutUs) return null

  const subtitle = aboutUs.section_subtitle || ''
  const title = aboutUs.section_title || ''
  const imgSrc = aboutUs.image ? assetUrl(aboutUs.image) : ''
  const accentColor =
    siteConfig?.primaryColor && siteConfig.primaryColor !== '#1565C0'
      ? siteConfig.primaryColor
      : undefined

  const paragraphs =
    aboutUs.description && String(aboutUs.description).trim()
      ? String(aboutUs.description)
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean)
      : []

  const showStats = aboutUs.show_stats !== undefined ? Boolean(aboutUs.show_stats) : true
  const rawStats = Array.isArray(aboutUs.stats) ? aboutUs.stats : []
  const stats = rawStats
    .filter((s) => Number(s.status ?? 1) === 1 && s.label)
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))

  if (!subtitle && !title && !imgSrc && paragraphs.length === 0 && (!showStats || stats.length === 0)) {
    return null
  }

  const gridCols =
    stats.length === 1
      ? 'grid-cols-1 max-w-xs mx-auto'
      : stats.length === 2
        ? 'grid-cols-2 max-w-xl mx-auto'
        : stats.length === 3
          ? 'grid-cols-1 sm:grid-cols-3'
          : 'grid-cols-2 md:grid-cols-4'

  return (
    <section id="about-trust" className="relative overflow-hidden bg-[#EAF5F9] py-16 lg:py-24">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 relative z-10">
        <div
          className={
            imgSrc
              ? 'grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center'
              : 'max-w-4xl mx-auto'
          }
        >
          {imgSrc && (
            <div>
              <img
                src={imgSrc}
                alt={title}
                className="w-full rounded-[16px] shadow-sm object-cover"
              />
            </div>
          )}

          <div className={imgSrc ? 'lg:pr-4' : ''}>
            {subtitle && (
              <div className="ks-subtitle" style={accentColor ? { color: accentColor } : undefined}>
                {subtitle}
              </div>
            )}
            {title && (
              <h2 className="text-3xl sm:text-4xl lg:text-[46px] leading-[1.18] text-[#363F4B] mb-5">
                {title}
              </h2>
            )}
            {paragraphs.length > 0 && (
              <div className="space-y-4 text-[16px] leading-[30px] text-[#414b5a]">
                {paragraphs.map((para, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>

        {showStats && stats.length > 0 && (
          <div className={`mt-14 lg:mt-20 grid ${gridCols} gap-8`}>
            {stats.map((stat, idx) => (
              <div key={stat._id || `${stat.label}-${idx}`} className="text-center">
                <h3 className="text-[40px] sm:text-[48px] leading-tight text-[#363F4B] mb-1 font-normal">
                  <AnimatedCounter target={stat.value ?? stat.target ?? 0} />
                  {stat.suffix ?? '+'}
                </h3>
                <p className="text-[15px] text-[#414b5a]">{stat.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <img
        src={patternD3}
        alt="Pattern"
        className="hidden md:block absolute w-1/5 right-0 -bottom-24 z-0 pointer-events-none select-none"
      />
    </section>
  )
}
