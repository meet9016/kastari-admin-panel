'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { memberApi, assetUrl } from '../../lib/api'
import { PUBLIC_ENDPOINTS } from '../../utils/endpoints'
import { useWebData } from './WebLayout'

const getInitials = (name = '') => {
  const cleaned = String(name)
    .replace(/^(late\.?|shri|smt\.?|mr\.?|mrs\.?|dr\.?)\s+/i, '')
    .trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'M'
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

function MemberAvatar({ member }) {
  const [imgFailed, setImgFailed] = useState(false)
  const imgSrc = member.image ? assetUrl(member.image) : ''

  useEffect(() => {
    setImgFailed(false)
  }, [imgSrc])

  return (
    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden shrink-0 border-2 border-[#EAF5F9] shadow-xs bg-[#EAF5F9] flex items-center justify-center">
      {imgSrc && !imgFailed ? (
        <img
          src={imgSrc}
          alt={member.name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <span
          className="ks-font-heading text-2xl sm:text-3xl font-normal text-[#363F4B] select-none"
          aria-hidden="true"
        >
          {getInitials(member.name)}
        </span>
      )}
    </div>
  )
}

export default function ManagementDirectory({
  category,
  defaultSubtitle = 'Management',
  defaultTitle = 'Management'
}) {
  const { siteConfig = {} } = useWebData() || {}
  const [page, setPage] = useState({
    hero_subtitle: defaultSubtitle,
    hero_title: defaultTitle,
    hero_breadcrumb_label: defaultTitle,
    status: 1
  })
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  const accentColor =
    siteConfig?.primaryColor && siteConfig.primaryColor !== '#1565C0'
      ? siteConfig.primaryColor
      : '#eaa68b'

  const fetchData = useCallback(async () => {
    try {
      const res = await memberApi.get(PUBLIC_ENDPOINTS.MANAGEMENT(category), { silent: true })
      const data = res.data?.data || {}
      if (data.page) setPage(data.page)
      if (Array.isArray(data.members)) setMembers(data.members)
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [category])

  useEffect(() => {
    fetchData()
    window.addEventListener('web-theme-updated', fetchData)
    return () => window.removeEventListener('web-theme-updated', fetchData)
  }, [fetchData])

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

      {/* Members Grid */}
      <section className="bg-white py-16 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="flex items-center gap-5 animate-pulse p-2">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-slate-200 shrink-0" />
                  <div className="flex-1 space-y-2.5">
                    <div className="h-5 w-3/4 bg-slate-200 rounded" />
                    <div className="h-4 w-1/3 bg-slate-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : members.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-[#f8f9fb] p-12 text-center">
              <p className="text-[#414b5a] text-[16px]">
                No members have been added yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-x-12 lg:gap-y-10">
              {members.map((member) => (
                <div
                  key={member.id || member._id}
                  className="flex items-center gap-5 sm:gap-6 group"
                >
                  <MemberAvatar member={member} />

                  <div className="min-w-0">
                    <h3 className="text-[21px] sm:text-[23px] leading-snug text-[#363F4B] font-normal mb-1 group-hover:text-[#eaa68b] transition-colors">
                      {member.name}
                    </h3>
                    {member.designation && (
                      <p className="text-[15px] text-[#414b5a] leading-relaxed">
                        {member.designation}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
