'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { ArrowUp } from 'lucide-react'
import WebHeader from './WebHeader'
import WebFooter from './WebFooter'
import { memberApi } from '../../lib/api'
import { PUBLIC_ENDPOINTS } from '../../utils/endpoints'

const WebDataContext = createContext({
  siteConfig: {},
  navbar: [],
  banners: [],
  activities: [],
  newsEvents: [],
  aboutUs: null,
  loading: true
})

export const useWebData = () => useContext(WebDataContext)

export default function WebLayout({ children }) {
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [homeData, setHomeData] = useState({
    siteConfig: {},
    navbar: [],
    banners: [],
    activities: [],
    newsEvents: [],
    aboutUs: null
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
            newsEvents: Array.isArray(data.newsEvents) ? data.newsEvents : [],
            aboutUs: data.aboutUs || null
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
    <WebDataContext.Provider value={{ ...homeData, loading }}>
      <div className="ks-site min-h-screen bg-white flex flex-col justify-between w-full relative">
        <WebHeader siteConfig={homeData.siteConfig} navbar={homeData.navbar} />
        <main className="flex-1 w-full">
          {children}
        </main>
        <WebFooter siteConfig={homeData.siteConfig} navbar={homeData.navbar} />

        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center gap-3">
          <a
            href="https://wa.me/919574009355"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            title="WhatsApp: +91 95740 09355"
            className="w-11 h-11 rounded-full bg-[#25D366] hover:bg-[#1ebe57] text-white shadow-lg hover:scale-105 transition-all duration-300 flex items-center justify-center"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-6 h-6"
              aria-hidden="true"
            >
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.12c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.37-.14-.2-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.59.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z" />
            </svg>
          </a>

          {showScrollTop && (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="w-10 h-10 rounded-full bg-[#eaa68b] hover:bg-[#363F4B] text-white shadow-lg transition-all duration-300 flex items-center justify-center cursor-pointer"
              aria-label="Scroll to top"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </WebDataContext.Provider>
  )
}
