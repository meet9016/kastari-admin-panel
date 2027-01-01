'use client'

import React from 'react'
import { iconConsultation, iconChat, iconHug } from '../../assets/kshatriya'

const FEATURES = [
  {
    icon: iconConsultation,
    title: 'Get Free Consultation',
    description: 'We offer free consultations to explore your concerns and begin your counseling journey with confidence and care.',
    className: 'bg-[#363F4B] text-white',
    headingClass: 'text-white',
    textClass: 'text-white/80'
  },
  {
    icon: iconChat,
    title: 'Personalized Counseling',
    description: 'Each client receives a personalized therapy plan to address challenges, set goals, and foster growth in a safe space where meaningful change is possible.',
    className: 'bg-[#EAF5F9] text-[#414b5a]',
    headingClass: 'text-[#363F4B]',
    textClass: 'text-[#414b5a]'
  },
  {
    icon: iconHug,
    title: 'Evidence-Based Methods',
    description: 'Our therapists use proven methods like CBT and mindfulness to support measurable progress, lasting stability, and renewed wellbeing.',
    className: 'bg-[#eaa68b]/20 text-[#414b5a]',
    headingClass: 'text-[#363F4B]',
    textClass: 'text-[#414b5a]'
  }
]

export default function FeatureHighlights() {
  return (
    <section className="w-full overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-3">
        {FEATURES.map((item) => (
          <div key={item.title} className={`p-8 sm:p-10 lg:p-12 ${item.className}`}>
            <img src={item.icon} alt={item.title} className="w-[70px] h-auto mt-2 mb-6" />
            <h2 className={`text-[24px] sm:text-[26px] leading-snug font-medium mb-3 ${item.headingClass}`}>
              {item.title}
            </h2>
            <p className={`text-[15px] leading-[28px] ${item.textClass}`}>
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
