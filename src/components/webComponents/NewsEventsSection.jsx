'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Calendar, MapPin, X } from 'lucide-react'
import { assetUrl } from '../../lib/api'
import { blog1, blog2, blog3 } from '../../assets/kshatriya'

const DEFAULT_NEWS = [
  {
    id: 'def-news-1',
    title: 'Understanding the Basics of Therapy',
    date: '2026-01-28',
    image: blog1,
    isLocalAsset: true,
    category: 'News',
    description: ''
  },
  {
    id: 'def-news-2',
    title: 'Key Benefits of Professional Counseling in 2026',
    date: '2026-01-26',
    image: blog2,
    isLocalAsset: true,
    category: 'News',
    description: ''
  },
  {
    id: 'def-news-3',
    title: 'Debunking Common Therapy Myths',
    date: '2026-01-20',
    image: blog3,
    isLocalAsset: true,
    category: 'News',
    description: ''
  }
]

export const formatNewsDate = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const day = date.toLocaleDateString('en-IN', { day: '2-digit' })
  const month = date.toLocaleDateString('en-IN', { month: 'short' })
  const year = date.getFullYear()
  return `${day} ${month}, ${year}`
}

export default function NewsEventsSection({ newsEvents = [], siteConfig = {}, showAllItems = false }) {
  const [selectedItem, setSelectedItem] = useState(null)

  const items = Array.isArray(newsEvents) && newsEvents.length > 0 ? newsEvents : DEFAULT_NEWS
  const visibleItems = showAllItems ? items : items.slice(0, 4)

  return (
    <section id="news-events" className="py-16 lg:py-24 bg-[#fdf4f0]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <div className="ks-subtitle text-[13px] sm:text-[14px]">
              {siteConfig.news_subtitle || 'From the Media'}
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-[52px] leading-tight text-[#363F4B]">
              {siteConfig.news_title || 'Latest News & Events'}
            </h2>
          </div>

          {!showAllItems && (
            <div className="sm:text-right">
              <Link
                href={siteConfig.news_more_link && siteConfig.news_more_link !== '#' ? siteConfig.news_more_link : '/news-and-media'}
                className="inline-flex items-center gap-1.5 text-[17px] font-semibold text-[#363F4B] hover:text-[#eaa68b] transition-colors"
              >
                <span>{siteConfig.news_more_label || 'More articles'}</span>
                <ChevronRight className="w-5 h-5" />
              </Link>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
          {visibleItems.map((item, idx) => {
            const imgSrc = item.isLocalAsset
              ? item.image
              : (item.image ? assetUrl(item.image) : blog1)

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
                  <img
                    src={imgSrc}
                    alt={item.title}
                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
                <div className="pt-5 px-2">
                  {item.date && (
                    <p className="text-[15px] text-[#4b5563] font-normal mb-2">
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
      </div>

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
                  src={selectedItem.isLocalAsset ? selectedItem.image : assetUrl(selectedItem.image)}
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
    </section>
  )
}
