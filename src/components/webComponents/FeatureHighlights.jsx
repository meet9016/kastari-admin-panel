'use client'

import React from 'react'

export default function FeatureHighlights({ features = [] }) {
  const items = Array.isArray(features) ? features.filter((item) => item && item.title) : []
  if (items.length === 0) return null

  return (
    <section className="w-full overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-3">
        {items.map((item) => (
          <div key={item.title} className={`p-8 sm:p-10 lg:p-12 ${item.className || 'bg-[#363F4B] text-white'}`}>
            {item.icon && <img src={item.icon} alt={item.title} className="w-[70px] h-auto mt-2 mb-6" />}
            <h2 className={`text-[24px] sm:text-[26px] leading-snug font-medium mb-3 ${item.headingClass || 'text-white'}`}>
              {item.title}
            </h2>
            {item.description && (
              <p className={`text-[15px] leading-[28px] ${item.textClass || 'text-white/80'}`}>
                {item.description}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
