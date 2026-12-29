'use client'

import React, { useState } from 'react'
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

const getDatePart = (value, part) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return part === 'day' ? '--' : ''
  if (part === 'day') return date.toLocaleDateString('en-IN', { day: '2-digit' })
  return date.toLocaleDateString('en-IN', { month: 'short' })
}

export default function NewsEventsSection({ newsEvents = [], siteConfig = {} }) {
  const [selectedItem, setSelectedItem] = useState(null)
  const [showAll, setShowAll] = useState(false)

  const items = Array.isArray(newsEvents) && newsEvents.length > 0 ? newsEvents : DEFAULT_NEWS
  const visibleItems = showAll ? items : items.slice(0, 3)

  return (
    <section id="news-events" className="py-16 lg:py-20 bg-[#eaa68b]/10">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="ks-subtitle">
              {siteConfig.news_subtitle || 'From the Media'}
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-[46px] leading-tight text-[#363F4B]">
              {siteConfig.news_title || 'Latest News & Events'}
            </h2>
          </div>

          <div className="sm:text-right">
            {siteConfig.news_more_link && siteConfig.news_more_link !== '#' ? (
              <a
                href={siteConfig.news_more_link}
                className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#363F4B] hover:text-[#eaa68b] transition-colors"
              >
                <span>{siteConfig.news_more_label || 'More articles'}</span>
                <ChevronRight className="w-4 h-4" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => items.length > 3 && setShowAll(!showAll)}
                className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#363F4B] hover:text-[#eaa68b] transition-colors cursor-pointer"
              >
                <span>{showAll ? 'Show less' : (siteConfig.news_more_label || 'More articles')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {visibleItems.map((item, idx) => {
            const imgSrc = item.isLocalAsset
              ? item.image
              : (item.image ? assetUrl(item.image) : blog1)

            return (
              <article
                key={item.id || idx}
                className="group cursor-pointer"
                onClick={() => {
                  if (item.link && item.link !== '#') {
                    window.location.href = item.link
                  } else if (item.description) {
                    setSelectedItem(item)
                  }
                }}
              >
                <div className="rounded-[16px] overflow-hidden relative bg-slate-200 aspect-[4/3]">
                  {item.date && (
                    <div className="absolute top-0 left-0 z-10 bg-[#363F4B] rounded-[12px] text-white px-4 py-3 m-5 text-center font-semibold shadow">
                      <div className="text-[34px] leading-none mb-0.5">{getDatePart(item.date, 'day')}</div>
                      <span className="text-[14px]">{getDatePart(item.date, 'month')}</span>
                    </div>
                  )}
                  <img
                    src={imgSrc}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
                <div className="pt-5">
                  <h3 className="text-[24px] leading-snug text-[#363F4B] group-hover:text-[#eaa68b] transition-colors">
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
            className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedItem.image && (
              <img
                src={selectedItem.isLocalAsset ? selectedItem.image : assetUrl(selectedItem.image)}
                alt={selectedItem.title}
                className="w-full h-64 object-cover shrink-0"
              />
            )}
            <div className="p-6 overflow-y-auto">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 text-xs font-semibold text-[#414b5a] mb-1.5">
                    {selectedItem.category && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#eaa68b]/20 text-[#363F4B]">
                        {selectedItem.category}
                      </span>
                    )}
                    {selectedItem.date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#eaa68b]" />
                        {new Date(selectedItem.date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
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
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0"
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
