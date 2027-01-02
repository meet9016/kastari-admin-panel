'use client'

import React, { useEffect } from 'react'
import { faviconImg } from '../../assets/kshatriya'
import { startGlobalLoader, stopGlobalLoader } from '../../lib/globalLoader'

export default function Loader({
  fullScreen = false,
  text = 'Loading...',
  size = 'md',
  brand = true,
  isOverlayRoot = false
}) {
  // Delegate ALL non-root loaders to the single centered GlobalLoaderOverlay.
  // Guarantees strictly ONE centered loader across the entire Admin Panel & User Panel,
  // with zero duplicate loaders and zero transition jump/flicker ("jatko").
  useEffect(() => {
    if (isOverlayRoot) return undefined
    startGlobalLoader(text || 'Loading...', Boolean(fullScreen))
    return () => {
      stopGlobalLoader()
    }
  }, [isOverlayRoot, text, fullScreen])

  if (!isOverlayRoot) {
    if (fullScreen) return null
    return <div className={size === 'sm' ? 'min-h-[160px] w-full' : 'min-h-[240px] w-full'} aria-hidden="true" />
  }

  const isSmall = size === 'sm'
  const ringBox = isSmall ? 'w-28 h-28' : 'w-44 h-44'
  const sealBox = isSmall ? 'w-[72px] h-[72px] p-1' : 'w-28 h-28 p-1.5'

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex flex-col items-center justify-center gap-5 select-none"
    >
      {/* Animated Kshatriya Emblem Floating Directly (No Box) */}
      <div className={`relative flex items-center justify-center ${ringBox} shrink-0`}>
        {/* Warm vibrant diya aura */}
        <div
          className="absolute -inset-4 rounded-full blur-2xl ks-aura pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(234,166,139,0.58) 0%, rgba(67,56,202,0.18) 55%, transparent 100%)'
          }}
        />

        {/* Expanding concentric ripple waves */}
        <span className="absolute inset-3 rounded-full border-2 border-[#eaa68b]/85 ks-ripple pointer-events-none" />
        <span className="absolute inset-3 rounded-full border-2 border-[#000080]/35 ks-ripple-delay pointer-events-none" />

        {/* Outer bold rotating gradient dual-arc ring */}
        <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full ks-orbit-cw" aria-hidden="true">
          <defs>
            <linearGradient id="ks-loader-arc-1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#000080" />
              <stop offset="55%" stopColor="#eaa68b" />
              <stop offset="100%" stopColor="#000080" stopOpacity="0.15" />
            </linearGradient>
            <linearGradient id="ks-loader-arc-2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#eaa68b" />
              <stop offset="100%" stopColor="#000080" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <circle
            cx="80"
            cy="80"
            r="73"
            fill="none"
            stroke="#000080"
            strokeOpacity="0.12"
            strokeWidth="3"
          />
          <circle
            cx="80"
            cy="80"
            r="73"
            fill="none"
            stroke="url(#ks-loader-arc-1)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="145 315"
          />
          <circle
            cx="80"
            cy="80"
            r="73"
            fill="none"
            stroke="url(#ks-loader-arc-2)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="95 365"
            strokeDashoffset="-230"
          />
        </svg>

        {/* Middle counter-rotating dotted mandala ring */}
        <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full ks-orbit-ccw" aria-hidden="true">
          <circle
            cx="80"
            cy="80"
            r="61"
            fill="none"
            stroke="#eaa68b"
            strokeOpacity="0.95"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeDasharray="2 11"
          />
        </svg>

        {/* Orbiting luminous dots */}
        <div className="absolute inset-0 ks-orbit-dots pointer-events-none" aria-hidden="true">
          <span className="absolute top-[2px] left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#eaa68b] shadow-[0_0_16px_rgba(234,166,139,1)] ring-2 ring-white" />
          <span className="absolute bottom-[2px] left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#000080] shadow-[0_0_12px_rgba(0,0,128,0.65)] ring-2 ring-white" />
        </div>

        {/* Central Kshatriya Samaj Emblem Seal (sharp & readable, never upside down) */}
        <div className={`relative z-10 ${sealBox} rounded-full bg-white shadow-[0_12px_36px_rgba(0,0,70,0.2)] ring-2 ring-[#eaa68b]/80 flex items-center justify-center ks-logo-breathe`}>
          <img
            src={faviconImg}
            alt="Shri Surat Kshatriya Samaj Trust"
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            className="w-full h-full object-contain rounded-full select-none"
            draggable={false}
          />
        </div>
      </div>

      {/* Text & Shimmer Bar Directly on Bright Frosted Backdrop (No Box) */}
      <div className="flex flex-col items-center gap-1.5 text-center">
        {brand && !isSmall && (
          <p className="text-sm font-extrabold tracking-[0.2em] uppercase text-[#000080] dark:text-white drop-shadow-[0_1px_8px_rgba(255,255,255,0.9)]">
            Shri Surat Kshatriya Samaj
          </p>
        )}

        {text && (
          <span className="text-xs font-semibold tracking-wider text-[#1e293b] dark:text-white/90 drop-shadow-[0_1px_6px_rgba(255,255,255,0.9)]">
            {text}
          </span>
        )}

        <div className="relative w-40 h-1.5 mt-1.5 rounded-full overflow-hidden bg-[#000080]/15 dark:bg-white/25">
          <div className="absolute inset-y-0 left-0 w-16 rounded-full bg-gradient-to-r from-[#000080] via-[#eaa68b] to-[#000080] ks-shimmer-bar" />
        </div>
      </div>
    </div>
  )
}
