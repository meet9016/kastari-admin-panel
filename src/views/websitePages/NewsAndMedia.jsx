'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Calendar, MapPin, X } from 'lucide-react'
import { useWebData } from '../../components/webComponents/WebLayout'
import { formatNewsDate } from '../../components/webComponents/NewsEventsSection'
import { assetUrl } from '../../lib/api'

export default function NewsAndMedia() {
  const { siteConfig = {}, newsEvents = [], loading = false } = useWebData() || {}
  const [selectedItem, setSelectedItem] = useState(null)

  const accentColor =
    siteConfig?.primaryColor && siteConfig.primaryColor !== '#1565C0'
      ? siteConfig.primaryColor
      : '#eaa68b'

  const filteredItems = Array.isArray(newsEvents) ? newsEvents : []

  return (
    <div className="w-full">
      {/* Page Hero / Breadcrumb Banner matching reference news-and-media */}
      <section className="bg-white pt-16 pb-10 sm:pt-20 sm:pb-12 border-b border-slate-100">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 text-center">
          {siteConfig.news_page_subtitle && (
            <div className="ks-subtitle text-[13px] sm:text-[14px] mb-2" style={{ color: accentColor }}>
              {siteConfig.news_page_subtitle}
            </div>
          )}
          <h1 className="text-4xl sm:text-5xl lg:text-[56px] leading-[1.15] text-[#363F4B] font-normal">
            News &amp; Media
          </h1>
          <ul className="mt-4 inline-flex items-center justify-center gap-2 text-[15px] text-[#414b5a]">
            <li>
              <Link href="/" className="hover:text-[#eaa68b] transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true" className="text-slate-400">
              <ChevronRight className="w-4 h-4" />
            </li>
            <li className="font-semibold text-[#363F4B]">News &amp; Media</li>
          </ul>
        </div>
      </section>

      {/* Dynamic News & Events Grid matching reference screenshot & news-and-media */}
      <section className="py-16 lg:py-24 bg-[#fdf4f0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-12">
              {[1, 2, 3].map((n) => (
                <div key={n} className="space-y-4 animate-pulse">
                  <div className="rounded-[10px] bg-white aspect-[4/3]" />
                  <div className="h-3.5 bg-white/80 rounded w-28 mx-auto" />
                  <div className="h-6 bg-white/80 rounded w-56 mx-auto" />
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 text-[16px] text-[#414b5a]">
              No news or events published yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-12">
              {filteredItems.map((item, idx) => {
                const imgSrc = item.image ? assetUrl(item.image) : ''
                return (
                  <article
                    key={item.id || idx}
                    className="group cursor-pointer text-center"
                    onClick={() => {
                      if (item.link && item.link !== '#') {
                        window.location.href = item.link
                      } else {
                        setSelectedItem(item)
                      }
                    }}
                  >
                    <div className="rounded-[10px] overflow-hidden bg-white aspect-[4/3] flex items-center justify-center shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100/80 transition-shadow duration-300 group-hover:shadow-md">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={item.title}
                          className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110"
                        />
                      ) : (
                        <Calendar className="w-10 h-10 text-slate-300" />
                      )}
                    </div>
                    <div className="pt-4 px-2">
                      {item.date && (
                        <p className="text-[15px] text-[#4b5563] font-normal mb-1.5">
                          {formatNewsDate(item.date)}
                        </p>
                      )}
                      <h3 className="text-[22px] sm:text-[24px] leading-snug text-[#363F4B] group-hover:text-[#eaa68b] transition-colors">
                        {item.title}
                      </h3>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedItem.image && (
              <div className="bg-slate-50 flex items-center justify-center max-h-[55vh] overflow-hidden shrink-0">
                <img
                  src={assetUrl(selectedItem.image)}
                  alt={selectedItem.title}
                  className="max-h-[55vh] w-auto object-contain"
                />
              </div>
            )}
            <div className="p-6 overflow-y-auto">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#414b5a] mb-1.5">
                    {selectedItem.category && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#eaa68b]/20 text-[#363F4B]">
                        {selectedItem.category}
                      </span>
                    )}
                    {selectedItem.date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#eaa68b]" />
                        {formatNewsDate(selectedItem.date)}
                      </span>
                    )}
                    {selectedItem.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#eaa68b]" />
                        {selectedItem.location}
                      </span>
                    )}
                  </div>
                  <h3 className="text-2xl text-[#363F4B]">{selectedItem.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {selectedItem.description && (
                <p className="mt-4 text-[15px] text-[#414b5a] leading-relaxed whitespace-pre-line">
                  {selectedItem.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
