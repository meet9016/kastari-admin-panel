'use client'

import React, { useState } from 'react'
import { Sparkles, Image as ImageIcon } from 'lucide-react'
import Activities from './Activities'
import ActivityGalleryManager from './ActivityGalleryManager'

export default function ActivitiesTabs() {
  const [tab, setTab] = useState('gallery')

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setTab('home')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            tab === 'home'
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Home Activities</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('gallery')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            tab === 'gallery'
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span>Activity Gallery Pages (4)</span>
        </button>
      </div>

      {tab === 'home' ? <Activities /> : <ActivityGalleryManager />}
    </div>
  )
}
