'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Menu, Image as ImageIcon, Sparkles, Newspaper, Settings, ExternalLink, ChevronRight, ImageOff, Users, UserPlus } from 'lucide-react'
import api, { assetUrl, formatDate } from '../lib/api'

function StatCard({ title, total, active, icon: Icon, gradientClass, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-surface border border-border rounded-2xl p-5 shadow-sm flex items-center justify-between gap-3 transition-all duration-200 hover:shadow-md hover:border-primary/40 cursor-pointer"
    >
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 flex items-center justify-center rounded-2xl bg-gradient-to-br ${gradientClass} text-white shadow-sm shrink-0`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">{title}</p>
          <p className="text-2xl font-bold text-text mt-1">{total ?? 0}</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
            {active ?? 0} Active
          </p>
        </div>
      </div>
      <div className="w-8 h-8 rounded-full bg-surface-secondary flex items-center justify-center text-text-secondary">
        <ChevronRight className="w-4 h-4" />
      </div>
    </button>
  )
}

function RecentListCard({ title, routePath, items = [], emptyText }) {
  const router = useRouter()

  return (
    <div className="bg-surface border border-border rounded-2xl shadow-sm flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <h3 className="text-sm font-bold text-text">{title}</h3>
        <button
          type="button"
          onClick={() => router.push(routePath)}
          className="text-xs font-semibold text-primary hover:underline cursor-pointer"
        >
          Manage
        </button>
      </div>
      <div className="divide-y divide-border/70 flex-1">
        {items.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-text-secondary">{emptyText}</div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-secondary/30 transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                {item.image ? (
                  <img src={assetUrl(item.image)} alt={item.title} className="w-10 h-10 rounded-xl object-cover border border-border shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-surface-secondary border border-border flex items-center justify-center shrink-0">
                    <ImageOff className="w-4 h-4 text-text-secondary/50" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text truncate">{item.title}</p>
                  {item.date && <p className="text-xs text-text-secondary">{formatDate(item.date)}</p>}
                </div>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                  Number(item.status) === 1
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-500/10 text-slate-500'
                }`}
              >
                {Number(item.status) === 1 ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const router = useRouter()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    api.get('/dashboard')
      .then((res) => {
        if (mounted) {
          setData(res.data?.data || res.data || {})
          setLoading(false)
        }
      })
      .catch(() => {
        if (mounted) setLoading(false)
      })
    return () => { mounted = false }
  }, [])

  const counts = data?.counts || {}
  const recent = data?.recent || {}

  return (
    <div className="space-y-6 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Dashboard</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage Navbar, Banners, Kshatriya Samaj Activities, and Latest News &amp; Events.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/settings')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-secondary text-xs font-semibold text-text transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-primary" />
            Site Settings
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Open Website
          </a>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-surface border border-border animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard
            title="Navbar Items"
            total={counts.navbar?.total}
            active={counts.navbar?.active}
            icon={Menu}
            gradientClass="from-indigo-500 to-violet-500"
            onClick={() => router.push('/admin/navbar')}
          />
          <StatCard
            title="Banners"
            total={counts.banners?.total}
            active={counts.banners?.active}
            icon={ImageIcon}
            gradientClass="from-sky-500 to-blue-600"
            onClick={() => router.push('/admin/banners')}
          />
          <StatCard
            title="Samaj Activities"
            total={counts.activities?.total}
            active={counts.activities?.active}
            icon={Sparkles}
            gradientClass="from-emerald-500 to-teal-600"
            onClick={() => router.push('/admin/activities')}
          />
          <StatCard
            title="News & Events"
            total={counts.newsEvents?.total}
            active={counts.newsEvents?.active}
            icon={Newspaper}
            gradientClass="from-amber-500 to-orange-500"
            onClick={() => router.push('/admin/news-events')}
          />
          <StatCard
            title="Main Members"
            total={counts.mainMembers?.total}
            active={counts.mainMembers?.active}
            icon={Users}
            gradientClass="from-blue-600 to-indigo-600"
            onClick={() => router.push('/admin/members')}
          />
          <StatCard
            title="Sub Members"
            total={counts.subMembers?.total}
            active={counts.subMembers?.active}
            icon={UserPlus}
            gradientClass="from-rose-500 to-pink-600"
            onClick={() => router.push('/admin/members')}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <RecentListCard
          title="Recent Banners"
          routePath="/admin/banners"
          items={recent.banners}
          emptyText="No banners added yet"
        />
        <RecentListCard
          title="Samaj Activities"
          routePath="/admin/activities"
          items={recent.activities}
          emptyText="No activities added yet"
        />
        <RecentListCard
          title="Latest News & Events"
          routePath="/admin/news-events"
          items={recent.newsEvents}
          emptyText="No news & events added yet"
        />
      </div>
    </div>
  )
}
