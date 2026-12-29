'use client'

import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { assetUrl } from '../../lib/api'
import { service1, service2, service3, service4 } from '../../assets/kshatriya'

const DEFAULT_ACTIVITIES = [
  { id: 'act-1', title: 'Sneh Samelan', image: service1, isLocalAsset: true },
  { id: 'act-2', title: 'General Check Up', image: service2, isLocalAsset: true },
  { id: 'act-3', title: 'Tejashwi Tarlao', image: service3, isLocalAsset: true },
  { id: 'act-4', title: 'Samuh Lagna', image: service4, isLocalAsset: true }
]

export default function ActivitiesSection({ activities = [], siteConfig = {} }) {
  const [startIndex, setStartIndex] = useState(0)
  const [selectedActivity, setSelectedActivity] = useState(null)

  const items = Array.isArray(activities) && activities.length > 0 ? activities : DEFAULT_ACTIVITIES
  const visibleCount = 4
  const canNavigate = items.length > visibleCount

  const visibleActivities = canNavigate
    ? Array.from({ length: visibleCount }, (_, i) => items[(startIndex + i) % items.length])
    : items

  const handlePrev = () => setStartIndex((prev) => (prev - 1 + items.length) % items.length)
  const handleNext = () => setStartIndex((prev) => (prev + 1) % items.length)

  return (
    <section id="activities" className="py-16 lg:py-20 bg-white">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="ks-subtitle">
              {siteConfig.activities_subtitle || 'Our Activities'}
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-[46px] leading-tight text-[#363F4B]">
              {siteConfig.activities_title || 'Kshatriya Samaj Activities'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={!canNavigate}
              aria-label="Previous activities"
              className="w-10 h-10 rounded-full border border-slate-300 flex items-center justify-center text-[#363F4B] hover:bg-[#eaa68b] hover:text-white hover:border-[#eaa68b] transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={!canNavigate}
              aria-label="Next activities"
              className="w-10 h-10 rounded-full border border-slate-300 flex items-center justify-center text-[#363F4B] hover:bg-[#eaa68b] hover:text-white hover:border-[#eaa68b] transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {visibleActivities.map((item, idx) => {
            const imgSrc = item.isLocalAsset
              ? item.image
              : (item.image ? assetUrl(item.image) : service1)

            return (
              <div
                key={item.id || idx}
                className="group text-center flex flex-col items-center cursor-pointer"
                onClick={() => {
                  if (item.link && item.link !== '#') {
                    window.location.href = item.link
                  } else if (item.description) {
                    setSelectedActivity(item)
                  }
                }}
              >
                <div className="w-full max-w-[260px] aspect-square rounded-full overflow-hidden mb-5 bg-slate-100">
                  <img
                    src={imgSrc}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
                <h3 className="text-[24px] leading-snug text-[#363F4B] font-normal">
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className="text-xs text-[#414b5a] mt-1">{item.subtitle}</p>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {selectedActivity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedActivity(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedActivity.image && (
              <img
                src={selectedActivity.isLocalAsset ? selectedActivity.image : assetUrl(selectedActivity.image)}
                alt={selectedActivity.title}
                className="w-full h-60 object-cover"
              />
            )}
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-2xl text-[#363F4B]">{selectedActivity.title}</h3>
                  {selectedActivity.subtitle && (
                    <p className="text-xs font-semibold uppercase tracking-wider mt-1 text-[#eaa68b]">
                      {selectedActivity.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedActivity(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {selectedActivity.description && (
                <p className="mt-4 text-[15px] text-[#414b5a] leading-relaxed whitespace-pre-line">
                  {selectedActivity.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
