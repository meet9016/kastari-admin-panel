'use client'

import React, { useEffect, useState } from 'react'
import { subscribeGlobalLoader } from '../../lib/globalLoader'
import Loader from './Loader'

export default function GlobalLoaderOverlay() {
  const [state, setState] = useState({ visible: false, text: 'Loading...' })

  useEffect(() => subscribeGlobalLoader(setState), [])

  // Keep single centered Loader mounted so the logo stays decoded (zero flash/blank circle)
  // and fade smoothly via opacity (zero jerk/"jatko").
  return (
    <div
      className={`fixed inset-0 z-[99999] flex items-center justify-center bg-white/30 dark:bg-black/35 backdrop-blur-[6px] transition-opacity duration-200 ease-out ${
        state.visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!state.visible}
    >
      <Loader isOverlayRoot text={state.text} />
    </div>
  )
}
