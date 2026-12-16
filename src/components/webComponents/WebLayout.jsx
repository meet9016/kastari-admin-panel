import React, { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { ArrowUp } from 'lucide-react'
import WebHeader from './WebHeader'
import WebFooter from './WebFooter'
import { memberApi } from '../../lib/api'
import { PUBLIC_ENDPOINTS } from '../../utils/endpoints'

export default function WebLayout() {
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [homeData, setHomeData] = useState({
    siteConfig: {},
    navbar: [],
    banners: [],
    activities: [],
    newsEvents: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    const fetchPublicData = async () => {
      try {
        const res = await memberApi.get(PUBLIC_ENDPOINTS.HOME, { silent: true })
        const data = res.data?.data || res.data || {}
        if (mounted) {
          setHomeData({
            siteConfig: data.siteConfig || {},
            navbar: Array.isArray(data.navbar) ? data.navbar : [],
            banners: Array.isArray(data.banners) ? data.banners : [],
            activities: Array.isArray(data.activities) ? data.activities : [],
            newsEvents: Array.isArray(data.newsEvents) ? data.newsEvents : []
          })
        }
      } catch (_) {
      } finally {
        if (mounted) setLoading(false)
      }
    }

    fetchPublicData()
    window.addEventListener('web-theme-updated', fetchPublicData)
    return () => {
      mounted = false
      window.removeEventListener('web-theme-updated', fetchPublicData)
    }
  }, [])

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 250)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div className="ks-site min-h-screen bg-white flex flex-col justify-between w-full relative">
      <WebHeader siteConfig={homeData.siteConfig} navbar={homeData.navbar} />
      <main className="flex-1 w-full">
        <Outlet context={{ ...homeData, loading }} />
      </main>
      <WebFooter siteConfig={homeData.siteConfig} />

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 z-50 w-10 h-10 rounded-full bg-[#eaa68b] hover:bg-[#363F4B] text-white shadow-lg transition-all duration-300 flex items-center justify-center"
          aria-label="Scroll to top"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  )
}
