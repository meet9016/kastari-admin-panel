'use client'

import React, { useCallback, useEffect, useState } from 'react'
import {
  Phone, Save, ExternalLink, RefreshCw, MapPin, Mail, Instagram, Clock, LayoutTemplate
} from 'lucide-react'
import api from '../lib/api'
import { CONTACT_US_ENDPOINTS } from '../utils/endpoints'
import { toast } from '../lib/toast'
import Loader from '../components/common/Loader'
import Button from '../components/common/Button'
import Switch from '../components/common/Switch'

const inputCls =
  'w-full px-3.5 py-2.5 bg-input-bg text-text border border-border rounded-xl text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all'

const labelCls = 'block text-xs font-semibold tracking-wide text-text-secondary mb-1.5'

const EMPTY_FORM = {
  hero_subtitle: 'What Do We',
  hero_title: 'Contact Us',
  hero_breadcrumb_label: 'Contact Us',
  section_subtitle: 'Write a Message',
  section_title: 'Get In Touch',
  description:
    "Have a question, suggestion, or just want to say hi? We're here and happy to hear from you!",
  address: 'Singapuri Wadi, Salabatpura, Surat - 395003.',
  email: 'info@kshatriyasamaaj.org',
  phone: '+91 261 2325686',
  instagram_label: '',
  instagram_url: '',
  timing: '',
  map_embed_url: '',
  show_map: true,
  status: 1
}

export default function ContactUsManager() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(CONTACT_US_ENDPOINTS.GET)
      const data = res.data?.data || {}
      setForm({
        hero_subtitle: data.hero_subtitle ?? 'What Do We',
        hero_title: data.hero_title ?? 'Contact Us',
        hero_breadcrumb_label: data.hero_breadcrumb_label ?? 'Contact Us',
        section_subtitle: data.section_subtitle ?? 'Write a Message',
        section_title: data.section_title ?? 'Get In Touch',
        description: data.description ?? '',
        address: data.address ?? '',
        email: data.email ?? '',
        phone: data.phone ?? '',
        instagram_label: data.instagram_label ?? '',
        instagram_url: data.instagram_url ?? '',
        timing: data.timing ?? '',
        map_embed_url: data.map_embed_url ?? '',
        show_map: data.show_map !== undefined ? Boolean(data.show_map) : true,
        status: Number(data.status ?? 1)
      })
      setFieldErrors({})
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const errors = {}
    if (!form.hero_title.trim()) errors.hero_title = 'Hero title is required'
    if (!form.section_title.trim()) errors.section_title = 'Section title is required'
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      toast.error('Please fill required fields')
      return
    }

    setSaving(true)
    try {
      const res = await api.put(CONTACT_US_ENDPOINTS.UPDATE, form, {
        headers: { 'Content-Type': 'application/json' }
      })
      const saved = res.data?.data || {}
      if (saved.map_embed_url !== undefined) {
        setForm((prev) => ({ ...prev, map_embed_url: saved.map_embed_url }))
      }
      toast.success('Contact Us page saved successfully')
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[380px]">
        <Loader />
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface rounded-2xl border border-border p-5 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-text leading-tight">Contact Us Page</h1>
            <p className="text-xs text-text-secondary mt-0.5">
              Manage Contact Us page banner, address, phone, email, Instagram, office timing, and Google Map embed.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Switch
            checked={Number(form.status) === 1}
            onChange={(checked) => updateField('status', checked ? 1 : 0)}
            activeLabel="Live"
            inactiveLabel="Hidden"
          />
          <a
            href="/contact-us"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-secondary hover:bg-border/50 px-3.5 py-2 text-xs font-semibold text-text transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Page</span>
          </a>
          <button
            type="button"
            onClick={fetchData}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-secondary px-3 py-2 text-xs font-semibold text-text-secondary cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reload</span>
          </button>
          <Button type="submit" isLoading={saving} icon={<Save className="w-4 h-4" />}>
            Save Changes
          </Button>
        </div>
      </div>

      {/* Hero Settings */}
      <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="w-4 h-4 text-primary" />
          <h2 className="text-base font-bold text-text">Page Banner / Hero</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Hero Subtitle</label>
            <input
              type="text"
              className={inputCls}
              value={form.hero_subtitle}
              onChange={(e) => updateField('hero_subtitle', e.target.value)}
              placeholder="What Do We"
            />
          </div>
          <div>
            <label className={labelCls}>
              Hero Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className={`${inputCls} ${fieldErrors.hero_title ? 'border-red-500' : ''}`}
              value={form.hero_title}
              onChange={(e) => updateField('hero_title', e.target.value)}
              placeholder="Contact Us"
            />
            {fieldErrors.hero_title && <p className="text-xs text-red-500 mt-1">{fieldErrors.hero_title}</p>}
          </div>
          <div>
            <label className={labelCls}>Breadcrumb Label</label>
            <input
              type="text"
              className={inputCls}
              value={form.hero_breadcrumb_label}
              onChange={(e) => updateField('hero_breadcrumb_label', e.target.value)}
              placeholder="Contact Us"
            />
          </div>
        </div>
      </div>

      {/* Get In Touch Content + Contact Details */}
      <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-5">
        <h2 className="text-base font-bold text-text">Get In Touch Content & Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Section Subtitle</label>
            <input
              type="text"
              className={inputCls}
              value={form.section_subtitle}
              onChange={(e) => updateField('section_subtitle', e.target.value)}
              placeholder="Write a Message"
            />
          </div>
          <div>
            <label className={labelCls}>
              Section Heading <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className={`${inputCls} ${fieldErrors.section_title ? 'border-red-500' : ''}`}
              value={form.section_title}
              onChange={(e) => updateField('section_title', e.target.value)}
              placeholder="Get In Touch"
            />
            {fieldErrors.section_title && <p className="text-xs text-red-500 mt-1">{fieldErrors.section_title}</p>}
          </div>
        </div>

        <div>
          <label className={labelCls}>Intro Description</label>
          <textarea
            rows={2}
            className={`${inputCls} resize-y`}
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Have a question, suggestion, or just want to say hi?"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
          <div>
            <label className={`${labelCls} flex items-center gap-1.5`}>
              <MapPin className="w-3.5 h-3.5" /> Address
            </label>
            <input
              type="text"
              className={inputCls}
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Singapuri Wadi, Salabatpura, Surat - 395003."
            />
          </div>

          <div>
            <label className={`${labelCls} flex items-center gap-1.5`}>
              <Mail className="w-3.5 h-3.5" /> Email
            </label>
            <input
              type="email"
              className={inputCls}
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="info@kshatriyasamaaj.org"
            />
          </div>

          <div>
            <label className={`${labelCls} flex items-center gap-1.5`}>
              <Phone className="w-3.5 h-3.5" /> Phone
            </label>
            <input
              type="text"
              className={inputCls}
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              placeholder="+91 261 2325686"
            />
          </div>

          <div>
            <label className={`${labelCls} flex items-center gap-1.5`}>
              <Clock className="w-3.5 h-3.5" /> Office Timing (Optional)
            </label>
            <input
              type="text"
              className={inputCls}
              value={form.timing}
              onChange={(e) => updateField('timing', e.target.value)}
              placeholder="Monday - Saturday 10:00AM - 06:00PM"
            />
          </div>

          <div>
            <label className={`${labelCls} flex items-center gap-1.5`}>
              <Instagram className="w-3.5 h-3.5" /> Instagram Handle / Label (Optional)
            </label>
            <input
              type="text"
              className={inputCls}
              value={form.instagram_label}
              onChange={(e) => updateField('instagram_label', e.target.value)}
              placeholder="e.g. @kshatriyasamajsurat"
            />
          </div>

          <div>
            <label className={labelCls}>Instagram Profile URL (Optional)</label>
            <input
              type="text"
              className={inputCls}
              value={form.instagram_url}
              onChange={(e) => updateField('instagram_url', e.target.value)}
              placeholder="https://instagram.com/..."
            />
          </div>
        </div>
      </div>

      {/* Google Map Embed */}
      <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-text">Google Map Embed</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Paste either the Google Maps embed URL or the full &lt;iframe&gt; snippet.
            </p>
          </div>
          <Switch
            checked={form.show_map}
            onChange={(checked) => updateField('show_map', checked)}
            activeLabel="Map Visible"
            inactiveLabel="Map Hidden"
          />
        </div>

        <input
          type="text"
          className={inputCls}
          value={form.map_embed_url}
          onChange={(e) => updateField('map_embed_url', e.target.value)}
          placeholder="https://www.google.com/maps/embed?..."
        />

        {form.show_map && form.map_embed_url && (
          <div className="rounded-xl overflow-hidden border border-border">
            <iframe
              title="Map Preview"
              src={form.map_embed_url}
              width="100%"
              height="300"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}
      </div>
    </form>
  )
}
