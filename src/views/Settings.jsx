'use client'

import React, { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Settings, Save, RefreshCw, Upload, X, Globe, Star,
  Mail, Phone, Facebook, Twitter, Instagram, Youtube, MessageCircle,
  Building2, MapPin, Clock, MousePointerClick, LayoutTemplate
} from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import Loader from '../components/common/Loader'
import { toast } from '../lib/toast'
import { confirm } from '../lib/confirm'
import { compressImage } from '../lib/imageCompressor'
import { faviconImg, logoImg } from '../assets/kshatriya'

const DEFAULT_COLORS = {
  primaryColor: '#eaa68b',
  secondaryColor: '#363F4B',
  backgroundColor: '#FFFFFF',
  textColor: '#363F4B',
  buttonColor: '#eaa68b',
  fontColor: '#FFFFFF',
  borderColor: '#EAF5F9',
  gradientStart: '#eaa68b',
  gradientEnd: '#363F4B'
}

const DEFAULT_CONFIG = {
  ...DEFAULT_COLORS,
  webLogo: '',
  favicon: '',
  name: 'Shri Surat Kshatriya Samaj Trust',
  address: 'Singapuri Wadi, Salabatpura, Surat - 395003.',
  timing: 'Monday - Saturday 08.00 - 18.00',
  email: 'info@kshatriyasamaaj.org',
  phone: '+91 261 2325686',
  facebook: '',
  instagram: '',
  youtube: '',
  twitter: '',
  whatsapp: '',
  cta_label: 'Book a Wadi',
  cta_link: '#',
  activities_subtitle: 'Our Activities',
  activities_title: 'Kshatriya Samaj Activities',
  news_subtitle: 'From the Media',
  news_title: 'Latest News & Events',
  news_more_label: 'More articles',
  news_more_link: '#',
  copyright_text: 'Copyright 2026 - Kshatriya Samaj.'
}

const WEB_THEME_KEYS = Object.keys(DEFAULT_CONFIG)

const persistWebThemeToLocalStorage = (theme) => {
  WEB_THEME_KEYS.forEach((key) => {
    const value = theme[key]
    const storageKey = `web_${key}`
    if (value === undefined || value === null || value === '') {
      localStorage.removeItem(storageKey)
    } else {
      localStorage.setItem(storageKey, String(value))
    }
  })
}

const ImageUploadField = ({ label, icon: Icon, value, fallbackPreview, onChange, onDelete, accept = 'image/*', hint }) => {
  const inputRef = useRef()
  const preview = value
    ? (typeof value === 'string' ? assetUrl(value) : URL.createObjectURL(value))
    : (fallbackPreview || null)

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-semibold tracking-wide text-text-secondary flex items-center gap-1.5">
        {Icon && <Icon className="w-3.5 h-3.5" />} {label}
      </label>
      <div
        className="relative group flex items-center justify-center border-2 border-dashed border-border rounded-xl overflow-hidden cursor-pointer transition-all hover:border-primary bg-surface-secondary"
        style={{ minHeight: 96 }}
        onClick={() => inputRef.current?.click()}
      >
        {preview ? (
          <>
            <img src={preview} alt={label} className="max-h-20 max-w-full object-contain p-2" />
            {value && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onDelete() }}
                className="absolute top-1.5 right-1.5 bg-error text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-1 py-4 text-text-secondary">
            <Upload className="w-5 h-5" />
            <span className="text-xs">Click to upload</span>
            {hint && <span className="text-xs opacity-60">{hint}</span>}
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => { if (e.target.files[0]) onChange(e.target.files[0]) }}
      />
    </div>
  )
}

const ColorInput = ({ label, value, keyName, onChange }) => (
  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-surface-secondary border border-border">
    <h4 className="text-sm font-semibold text-text">{label}</h4>
    <div className="flex items-center gap-3">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(keyName, e.target.value)}
        className="w-24 bg-input-bg text-text font-mono text-center text-sm py-1.5 border border-border rounded-lg outline-none"
      />
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(keyName, e.target.value)}
        className="w-10 h-8 rounded-lg border-0 bg-transparent outline-none cursor-pointer p-0 shrink-0"
      />
    </div>
  </div>
)

const TextInput = ({ label, icon: Icon, value, keyName, placeholder, type = 'text', onChange }) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-xs font-semibold tracking-wide text-text-secondary flex items-center gap-1.5">
      {Icon && <Icon className="w-3.5 h-3.5" />} {label}
    </label>
    <input
      type={type}
      value={value || ''}
      placeholder={placeholder}
      onChange={(e) => onChange && onChange(keyName, e.target.value)}
      className="bg-input-bg text-text text-sm py-2 px-3 border border-border rounded-xl outline-none focus:border-primary transition-colors w-full"
    />
  </div>
)

const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2 border-b border-border pb-3 mb-4">
    <Icon className="w-4 h-4 text-primary" />
    <h3 className="text-sm font-semibold text-text">{title}</h3>
  </div>
)

export default function SettingsPage() {
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  const [logoFiles, setLogoFiles] = useState({ webLogo: null, favicon: null })
  const router = useRouter()
  const pathname = usePathname() || '/admin/settings'
  const searchParams = useSearchParams()
  const tabFromUrl = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(tabFromUrl === 'theme' ? 'theme' : 'branding')
  const [loading, setLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)

  useEffect(() => {
    if (tabFromUrl && ['branding', 'theme'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl)
    }
  }, [tabFromUrl])

  const handleTabChange = (key) => {
    setActiveTab(key)
    router.replace(`${pathname}?tab=${key}`)
  }

  useEffect(() => {
    fetchConfig()
  }, [])

  const fetchConfig = async () => {
    setLoading(true)
    try {
      const res = await api.get('/get_app_theme')
      const data = res.data?.data || res.data || {}
      setConfig({
        ...DEFAULT_CONFIG,
        ...Object.keys(DEFAULT_CONFIG).reduce((acc, k) => {
          if (data[k] !== undefined && data[k] !== null && data[k] !== '') {
            acc[k] = data[k]
          }
          return acc
        }, {})
      })
      setLogoFiles({ webLogo: null, favicon: null })
    } catch (_) {
      toast.error('Failed to fetch site settings')
    } finally {
      setLoading(false)
    }
  }

  const handleConfigChange = (key, value) => setConfig((prev) => ({ ...prev, [key]: value }))

  const handleLogoChange = async (field, file) => {
    if (!file) return
    const maxDim = field === 'favicon' ? 128 : 512
    const compressed = await compressImage(file, { maxWidth: maxDim, maxHeight: maxDim, quality: 0.85 })
    setLogoFiles((prev) => ({ ...prev, [field]: compressed }))
  }

  const handleLogoDelete = (field) => {
    setLogoFiles((prev) => ({ ...prev, [field]: null }))
    setConfig((prev) => ({ ...prev, [field]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaveLoading(true)
    try {
      const payload = new FormData()
      const textFields = WEB_THEME_KEYS.filter((k) => k !== 'webLogo' && k !== 'favicon')
      textFields.forEach((key) => payload.append(key, config[key] ?? ''))

      ;['webLogo', 'favicon'].forEach((field) => {
        if (logoFiles[field]) {
          payload.append(field, logoFiles[field])
        } else {
          payload.append(field, config[field] || '')
        }
      })

      const updateRes = await api.put('/update_app_theme', payload, { timeout: 300000 })
      const updatedTheme = updateRes.data?.data || updateRes.data || config
      persistWebThemeToLocalStorage(updatedTheme)
      window.dispatchEvent(new Event('web-theme-updated'))
      window.dispatchEvent(new Event('storage'))
      toast.success('Site settings updated successfully!')
      fetchConfig()
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to save settings')
    } finally {
      setSaveLoading(false)
    }
  }

  const handleResetColors = async () => {
    if (!await confirm('Reset theme colors to defaults?', { confirmText: 'Reset', type: 'warning' })) return
    setConfig((prev) => ({ ...prev, ...DEFAULT_COLORS }))
  }

  if (loading) {
    return <div className="py-20"><Loader text="Loading site settings..." /></div>
  }

  return (
    <div className="space-y-6 animate-slide-up text-text">
      <div className="flex gap-2 border-b border-border">
        {[
          { key: 'branding', label: 'Navbar, Topbar & Branding', icon: Building2 },
          { key: 'theme', label: 'Theme Colors', icon: Settings }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => handleTabChange(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all -mb-px ${
              activeTab === tab.key
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {activeTab === 'branding' && (
          <div className="space-y-6">
            <div className="bg-card border border-border rounded-2xl p-6 shadow-glass-sm space-y-4">
              <SectionHeader icon={Globe} title="Logos & Icons" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <ImageUploadField
                  label="Website Navbar Logo"
                  icon={Globe}
                  value={logoFiles.webLogo || config.webLogo}
                  fallbackPreview={logoImg}
                  onChange={(f) => handleLogoChange('webLogo', f)}
                  onDelete={() => handleLogoDelete('webLogo')}
                  hint="Header/navbar logo"
                />
                <ImageUploadField
                  label="Favicon"
                  icon={Star}
                  value={logoFiles.favicon || config.favicon}
                  fallbackPreview={faviconImg}
                  onChange={(f) => handleLogoChange('favicon', f)}
                  onDelete={() => handleLogoDelete('favicon')}
                  hint="Browser tab icon (32x32)"
                />
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 shadow-glass-sm space-y-4">
              <SectionHeader icon={Building2} title="Trust & Topbar Info" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput label="Trust / Website Name" icon={Building2} keyName="name" value={config.name} placeholder="Shri Surat Kshatriya Samaj Trust" onChange={handleConfigChange} />
                <TextInput label="Topbar Address" icon={MapPin} keyName="address" value={config.address} placeholder="Singapuri Wadi, Salabatpura, Surat - 395003." onChange={handleConfigChange} />
                <TextInput label="Topbar Timing" icon={Clock} keyName="timing" value={config.timing} placeholder="Monday - Saturday 08.00 - 18.00" onChange={handleConfigChange} />
                <TextInput label="Phone Number" icon={Phone} keyName="phone" value={config.phone} placeholder="+91 261 2325686" onChange={handleConfigChange} />
                <TextInput label="Contact Email" icon={Mail} keyName="email" value={config.email} placeholder="info@kshatriyasamaaj.org" type="email" onChange={handleConfigChange} />
                <TextInput label="Copyright Text" icon={Globe} keyName="copyright_text" value={config.copyright_text} placeholder="Copyright 2026 - Kshatriya Samaj." onChange={handleConfigChange} />
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 shadow-glass-sm space-y-4">
              <SectionHeader icon={MousePointerClick} title="Navbar CTA Button" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput label="Button Label" icon={MousePointerClick} keyName="cta_label" value={config.cta_label} placeholder="Book a Wadi" onChange={handleConfigChange} />
                <TextInput label="Button Link" icon={Globe} keyName="cta_link" value={config.cta_link} placeholder="# or /book-wadi" onChange={handleConfigChange} />
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 shadow-glass-sm space-y-4">
              <SectionHeader icon={Globe} title="Topbar Social Links" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <TextInput label="Instagram" icon={Instagram} keyName="instagram" value={config.instagram} placeholder="https://instagram.com/..." onChange={handleConfigChange} />
                <TextInput label="Facebook" icon={Facebook} keyName="facebook" value={config.facebook} placeholder="https://facebook.com/..." onChange={handleConfigChange} />
                <TextInput label="YouTube" icon={Youtube} keyName="youtube" value={config.youtube} placeholder="https://youtube.com/..." onChange={handleConfigChange} />
                <TextInput label="Twitter / X" icon={Twitter} keyName="twitter" value={config.twitter} placeholder="https://twitter.com/..." onChange={handleConfigChange} />
                <TextInput label="WhatsApp" icon={MessageCircle} keyName="whatsapp" value={config.whatsapp} placeholder="https://wa.me/..." onChange={handleConfigChange} />
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 shadow-glass-sm space-y-4">
              <SectionHeader icon={LayoutTemplate} title="Homepage Section Headings" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput label="Activities Subtitle" keyName="activities_subtitle" value={config.activities_subtitle} placeholder="Our Activities" onChange={handleConfigChange} />
                <TextInput label="Activities Heading" keyName="activities_title" value={config.activities_title} placeholder="Kshatriya Samaj Activities" onChange={handleConfigChange} />
                <TextInput label="News & Events Subtitle" keyName="news_subtitle" value={config.news_subtitle} placeholder="From the Media" onChange={handleConfigChange} />
                <TextInput label="News & Events Heading" keyName="news_title" value={config.news_title} placeholder="Latest News & Events" onChange={handleConfigChange} />
                <TextInput label="News More Link Label" keyName="news_more_label" value={config.news_more_label} placeholder="More articles" onChange={handleConfigChange} />
                <TextInput label="News More Link URL" keyName="news_more_link" value={config.news_more_link} placeholder="#" onChange={handleConfigChange} />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saveLoading}
                className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-glow-primary transition-all duration-300"
              >
                <Save className="w-4 h-4" />
                {saveLoading ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'theme' && (
          <div className="bg-card border border-border rounded-2xl p-6 shadow-glass-sm space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-sm font-semibold text-text flex items-center gap-2">
                <Settings className="w-4 h-4 text-primary" /> Theme Color Tokens
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetColors}
                  className="flex items-center gap-2 bg-surface-secondary hover:bg-surface border border-border text-text-secondary hover:text-text px-3.5 py-2 rounded-xl text-sm font-semibold transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Defaults
                </button>
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-glow-primary transition-all duration-300"
                >
                  <Save className="w-4 h-4" />
                  {saveLoading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: 'Primary Highlight Color', key: 'primaryColor' },
                { label: 'Secondary Accent Color', key: 'secondaryColor' },
                { label: 'Global Background Canvas', key: 'backgroundColor' },
                { label: 'Base Typography Text', key: 'textColor' },
                { label: 'Primary Button Color', key: 'buttonColor' },
                { label: 'Button Label Color', key: 'fontColor' },
                { label: 'Card Border Color', key: 'borderColor' },
                { label: 'Gradient Start Token', key: 'gradientStart' },
                { label: 'Gradient End Token', key: 'gradientEnd' }
              ].map(({ label, key }) => (
                <ColorInput
                  key={key}
                  label={label}
                  value={config[key]}
                  keyName={key}
                  onChange={handleConfigChange}
                />
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
