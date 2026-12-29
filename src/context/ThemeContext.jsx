'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import chroma from 'chroma-js'

const ThemeContext = createContext()

export const useTheme = () => useContext(ThemeContext)

export const ThemeProvider = ({ children }) => {
  const [primaryColor, setPrimaryColor] = useState('#4338ca')
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('theme-primary-color')
    if (stored) {
      setPrimaryColor(stored)
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!primaryColor || !hydrated) return

    localStorage.setItem('theme-primary-color', primaryColor)

    try {
      const baseColor = chroma(primaryColor)

      const colors = {
        '--color-primary': baseColor.hex(),
        '--color-primary-hover': baseColor.darken(0.5).hex(),
        '--color-primary-active': baseColor.darken(1).hex(),
        '--color-primary-light': baseColor.brighten(1).hex(),
        '--color-primary-lighter': baseColor.brighten(2).hex(),
        '--color-primary-dark': baseColor.darken(1.5).hex(),
        '--color-primary-bg': chroma.mix('#ffffff', baseColor, 0.12).hex(),
        '--color-primary-glow': baseColor.alpha(0.2).css(),
        '--color-primary-border': baseColor.alpha(0.3).css(),
      }

      const root = document.documentElement
      Object.entries(colors).forEach(([key, value]) => {
        root.style.setProperty(key, value)
      })
    } catch (_) {}
  }, [primaryColor, hydrated])

  return (
    <ThemeContext.Provider value={{ primaryColor, setPrimaryColor }}>
      {children}
    </ThemeContext.Provider>
  )
}
