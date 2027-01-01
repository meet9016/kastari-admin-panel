'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, MapPin, Mail, Phone, Instagram, Clock } from 'lucide-react'
import { memberApi } from '../../lib/api'
import { PUBLIC_ENDPOINTS } from '../../utils/endpoints'
import { useWebData } from '../../components/webComponents/WebLayout'

const DEFAULT_MAP_EMBED_URL =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d518.5763858311573!2d72.83373303506795!3d21.185873267820206!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be04e5876e4a705%3A0xef097e0a87780ef5!2sShri%20Surat%20Kshatriya%20Samaj%20Trust!5e0!3m2!1sen!2sin!4v1796364825494!5m2!1sen!2sin'

export default function ContactUs() {
  const { siteConfig = {} } = useWebData() || {}
  const [contact, setContact] = useState(null)
  const [loading, setLoading] = useState(true)

  const accentColor =
    siteConfig?.primaryColor && siteConfig.primaryColor !== '#1565C0'
      ? siteConfig.primaryColor
      : '#eaa68b'

  const fetchData = useCallback(async () => {
    try {
      const res = await memberApi.get(PUBLIC_ENDPOINTS.CONTACT_US, { silent: true })
      if (res.data?.data) setContact(res.data.data)
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    window.addEventListener('web-theme-updated', fetchData)
    return () => window.removeEventListener('web-theme-updated', fetchData)
  }, [fetchData])

  if (!loading && contact && Number(contact.status ?? 1) === 0) {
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

  const heroSubtitle = contact?.hero_subtitle ?? 'What Do We'
  const heroTitle = contact?.hero_title ?? 'Contact Us'
  const breadcrumbLabel = contact?.hero_breadcrumb_label || heroTitle
  const sectionSubtitle = contact?.section_subtitle ?? 'Write a Message'
  const sectionTitle = contact?.section_title ?? 'Get In Touch'
  const description =
    contact?.description ??
    "Have a question, suggestion, or just want to say hi? We're here and happy to hear from you!"
  const address = contact?.address || siteConfig.address || 'Singapuri Wadi, Salabatpura, Surat - 395003.'
  const email = contact?.email || siteConfig.email || 'info@kshatriyasamaaj.org'
  const phone = contact?.phone || siteConfig.phone || '+91 261 2325686'
  const instagramUrl = contact?.instagram_url || siteConfig.instagram || ''
  const instagramLabel = contact?.instagram_label || (instagramUrl ? instagramUrl.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') : '')
  const timing = contact?.timing || ''
  const showMap = contact?.show_map !== undefined ? Boolean(contact.show_map) : true
  const mapUrl = contact?.map_embed_url || DEFAULT_MAP_EMBED_URL

  const infoCards = [
    address && { icon: MapPin, title: 'Address', value: address, href: null },
    email && { icon: Mail, title: 'Email', value: email, href: `mailto:${email}` },
    phone && { icon: Phone, title: 'Phone', value: phone, href: `tel:${phone}` },
    instagramLabel && {
      icon: Instagram,
      title: 'Instagram',
      value: instagramLabel,
      href: instagramUrl || null,
      external: true
    },
    timing && { icon: Clock, title: 'Timing', value: timing, href: null }
  ].filter(Boolean)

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

      {/* Main Contact Section */}
      <section className="bg-white py-16 lg:py-24">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div
            className={
              showMap && mapUrl
                ? 'grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-14 items-center'
                : 'max-w-3xl mx-auto'
            }
          >
            {/* Left Info Column */}
            <div>
              {sectionSubtitle && (
                <div className="ks-subtitle" style={{ color: accentColor }}>
                  {sectionSubtitle}
                </div>
              )}
              <h2 className="text-3xl sm:text-4xl lg:text-[46px] leading-[1.18] text-[#363F4B] mb-4 font-normal">
                {sectionTitle}
              </h2>
              {description && (
                <p className="text-[16px] leading-[30px] text-[#414b5a] max-w-lg mb-10 whitespace-pre-line">
                  {description}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7">
                {infoCards.map((card) => {
                  const Icon = card.icon
                  return (
                    <div key={card.title} className="flex items-start gap-4">
                      <div
                        className="w-14 h-14 rounded-[10px] text-white flex items-center justify-center shrink-0 shadow-xs"
                        style={{ backgroundColor: accentColor }}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[19px] leading-tight text-[#363F4B] font-normal mb-1">
                          {card.title}
                        </h3>
                        {card.href ? (
                          <a
                            href={card.href}
                            target={card.external ? '_blank' : undefined}
                            rel={card.external ? 'noopener noreferrer' : undefined}
                            className="text-[15px] leading-relaxed text-[#414b5a] hover:text-[#eaa68b] transition-colors break-words"
                          >
                            {card.value}
                          </a>
                        ) : (
                          <p className="text-[15px] leading-relaxed text-[#414b5a] break-words">
                            {card.value}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Right Google Map Column */}
            {showMap && mapUrl && (
              <div className="rounded-[16px] overflow-hidden border border-slate-100 shadow-sm bg-slate-100">
                <iframe
                  title={sectionTitle || 'Shri Surat Kshatriya Samaj Trust Location'}
                  src={mapUrl}
                  width="100%"
                  height="450"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
