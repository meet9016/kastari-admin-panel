'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, X } from 'lucide-react'
import { memberApi, assetUrl } from '../../lib/api'
import { PUBLIC_ENDPOINTS } from '../../utils/endpoints'
import { useWebData } from './WebLayout'

export default function ActivityGalleryView({
  slug,
  defaultSubtitle = 'Activities',
  defaultTitle = 'Activities'
}) {
  const { siteConfig = {} } = useWebData() || {}
  const [page, setPage] = useState({
    hero_subtitle: defaultSubtitle,
    hero_title: defaultTitle,
    hero_breadcrumb_label: defaultTitle,
    description: '',
    items: [],
    status: 1
  })
  const [loading, setLoading] = useState(true)
  const [lightboxItem, setLightboxItem] = useState(null)

  const accentColor =
    siteConfig?.primaryColor && siteConfig.primaryColor !== '#1565C0'
      ? siteConfig.primaryColor
      : '#eaa68b'

  const fetchData = useCallback(async () => {
    try {
      const res = await memberApi.get(PUBLIC_ENDPOINTS.ACTIVITY_PAGE(slug), { silent: true })
      const data = res.data?.data
      if (data) setPage(data)
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    fetchData()
    window.addEventListener('web-theme-updated', fetchData)
    return () => window.removeEventListener('web-theme-updated', fetchData)
  }, [fetchData])

  useEffect(() => {
    if (!lightboxItem) return
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxItem(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxItem])

  if (!loading && Number(page?.status ?? 1) === 0) {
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

  const heroSubtitle = page?.hero_subtitle ?? defaultSubtitle
  const heroTitle = page?.hero_title ?? defaultTitle
  const breadcrumbLabel = page?.hero_breadcrumb_label || heroTitle
  const items = Array.isArray(page?.items) ? page.items : []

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
            <li className="font-semibold text-[#363F4B]">{breadcrumbLabel}</li>
          </ul>
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="bg-white py-16 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          {page?.description && (
            <p className="max-w-3xl mx-auto text-center text-[16px] leading-[1.8] text-[#414b5a] mb-12 whitespace-pre-line">
              {page.description}
            </p>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="animate-pulse space-y-3">
                  <div className="aspect-[4/3] rounded-[12px] bg-slate-200" />
                  <div className="h-5 w-1/2 mx-auto bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-[#f8f9fb] p-12 text-center">
              <p className="text-[#414b5a] text-[16px]">
                No photos have been added yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
              {items.map((item, idx) => {
                const imgSrc = assetUrl(item.image)
                if (!imgSrc) return null
                const caption = item.title || heroTitle
                return (
                  <div
                    key={item._id || `${slug}-${idx}`}
                    className="group cursor-pointer"
                    onClick={() => setLightboxItem({ url: imgSrc, title: caption })}
                  >
                    <div className="rounded-[12px] overflow-hidden relative mb-4 bg-slate-100 aspect-[4/3] shadow-xs">
                      <img
                        src={imgSrc}
                        alt={caption}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <h3 className="text-center text-[22px] sm:text-[24px] leading-snug text-[#363F4B] font-normal group-hover:text-[#eaa68b] transition-colors">
                      {caption}
                    </h3>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxItem(null)}
            aria-label="Close preview"
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="max-w-4xl w-full text-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightboxItem.url}
              alt={lightboxItem.title}
              className="max-h-[80vh] w-auto mx-auto rounded-xl shadow-2xl object-contain"
            />
            {lightboxItem.title && (
              <p className="text-white text-lg mt-4 ks-font-heading">{lightboxItem.title}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
