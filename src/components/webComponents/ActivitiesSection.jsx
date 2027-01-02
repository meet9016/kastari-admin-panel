'use client'

import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { assetUrl } from '../../lib/api'

export default function ActivitiesSection({ activities = [], siteConfig = {} }) {
  const [startIndex, setStartIndex] = useState(0)
  const [selectedActivity, setSelectedActivity] = useState(null)

  const items = Array.isArray(activities) ? activities : []
  if (items.length === 0) return null

  const visibleCount = 4
  const canNavigate = items.length > visibleCount

  const visibleActivities = canNavigate
    ? Array.from({ length: visibleCount }, (_, i) => items[(startIndex + i) % items.length])
    : items

  const handlePrev = () => setStartIndex((prev) => (prev - 1 + items.length) % items.length)
  const handleNext = () => setStartIndex((prev) => (prev + 1) % items.length)

  return (
    <section id="activities" className="py-16 lg:py-20 bg-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            {siteConfig.activities_subtitle && (
              <div className="ks-subtitle">
                {siteConfig.activities_subtitle}
              </div>
            )}
            {siteConfig.activities_title && (
              <h2 className="text-3xl sm:text-4xl lg:text-[46px] leading-tight text-[#363F4B]">
                {siteConfig.activities_title}
              </h2>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={!canNavigate}
              aria-label="Previous activities"
              className="w-10 h-10 rounded-full bg-[#eaa68b] text-white flex items-center justify-center hover:opacity-80 transition-opacity disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={!canNavigate}
              aria-label="Next activities"
              className="w-10 h-10 rounded-full bg-[#eaa68b] text-white flex items-center justify-center hover:opacity-80 transition-opacity disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {visibleActivities.map((item, idx) => {
            const imgSrc = item.image ? assetUrl(item.image) : ''

            return (
              <div
                key={item.id || idx}
                className="group text-center cursor-pointer"
                onClick={() => {
                  if (item.link && item.link !== '#') {
                    window.location.href = item.link
                  } else if (item.description) {
                    setSelectedActivity(item)
                  }
                }}
              >
                <div className="w-full aspect-[4/3] overflow-hidden relative mb-4 bg-slate-100">
                  {imgSrc && (
                    <img
                      src={imgSrc}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.2]"
                    />
                  )}
                </div>
                <h3 className="text-[22px] sm:text-[24px] leading-snug text-[#363F4B] font-normal">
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
                src={assetUrl(selectedActivity.image)}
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
