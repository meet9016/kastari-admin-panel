import React from 'react'
import { Link } from 'react-router-dom'
import { Phone } from 'lucide-react'
import { ctaBgImg } from '../../assets/kshatriya'

export default function CtaBannerSection({ siteConfig = {} }) {
  const ctaLink = siteConfig.cta_link && siteConfig.cta_link !== '#' ? siteConfig.cta_link : '/book-wadi'
  const isExternalCta = /^https?:\/\//i.test(ctaLink)

  return (
    <section className="relative overflow-hidden bg-[#363F4B] text-white">
      <img
        src={ctaBgImg}
        alt="Background"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(0deg, rgba(54, 63, 75, 0.65) 0%, rgba(54, 63, 75, 0.55) 100%)'
        }}
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 py-16 lg:py-20">
            <h2 className="text-3xl sm:text-4xl lg:text-[46px] leading-[1.18] text-white mb-5">
              Take the First Step Toward Better Mental Health
            </h2>
            <p className="text-[16px] leading-[30px] text-white/90 mb-7">
              Our counseling services offer a safe space to talk openly, gain clarity, and develop healthier ways to handle stress, anxiety, relationships, and life challenges.
            </p>
            <div className="flex flex-wrap items-center gap-6">
              {isExternalCta ? (
                <a
                  href={ctaLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ks-btn-main"
                >
                  {siteConfig.cta_label || 'Book a Wadi'}
                </a>
              ) : (
                <Link
                  to={ctaLink}
                  className="ks-btn-main"
                >
                  {siteConfig.cta_label || 'Book a Wadi'}
                </Link>
              )}
              <div className="flex items-center gap-3 text-white">
                <Phone className="w-6 h-6" />
                <span className="text-[20px] font-semibold">
                  {siteConfig.phone || '+91 261 2325686'}
                </span>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 hidden lg:block" />
        </div>
      </div>
    </section>
  )
}
