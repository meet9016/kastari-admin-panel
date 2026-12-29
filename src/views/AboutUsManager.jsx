'use client'

import React, { useCallback, useEffect, useState } from 'react'
import {
  Info, Save, ExternalLink, Plus, Trash2, ArrowUp, ArrowDown,
  LayoutTemplate, BarChart3, Compass, FileText, Image as ImageIcon, RefreshCw
} from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import { ABOUT_US_ENDPOINTS } from '../utils/endpoints'
import { toast } from '../lib/toast'
import { confirm } from '../lib/confirm'
import { compressImage } from '../lib/imageCompressor'
import Loader from '../components/common/Loader'
import Button from '../components/common/Button'
import Switch from '../components/common/Switch'
import FileDropzone from '../components/common/FileDropzone'

const TABS = [
  { key: 'hero', label: 'Page Hero', icon: LayoutTemplate },
  { key: 'about', label: 'About Section', icon: FileText },
  { key: 'stats', label: 'Statistics Counters', icon: BarChart3 },
  { key: 'principles', label: 'Guiding Principles', icon: Compass }
]

const EMPTY_FORM = {
  hero_subtitle: 'What Do We',
  hero_title: 'About Us',
  hero_breadcrumb_label: 'About Us',
  section_subtitle: 'About Me',
  section_title: 'About Shri Surat Kshatriya Samaj Trust',
  description: '',
  stats: [],
  show_stats: true,
  principles_subtitle: 'About Our Practice',
  principles_title: 'Our Guiding Principles – Mission, Vision & Values',
  principles: [],
  show_principles: true,
  status: 1
}

const inputCls =
  'w-full px-3.5 py-2.5 bg-input-bg text-text border border-border rounded-xl text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all'

const labelCls = 'block text-xs font-semibold tracking-wide text-text-secondary mb-1.5'

export default function AboutUsManager() {
  const [activeTab, setActiveTab] = useState('about')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [existingImage, setExistingImage] = useState('')
  const [newImageFile, setNewImageFile] = useState(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  const fetchAboutUs = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(ABOUT_US_ENDPOINTS.GET)
      const data = res.data?.data || {}
      setForm({
        hero_subtitle: data.hero_subtitle ?? 'What Do We',
        hero_title: data.hero_title ?? 'About Us',
        hero_breadcrumb_label: data.hero_breadcrumb_label ?? 'About Us',
        section_subtitle: data.section_subtitle ?? 'About Me',
        section_title: data.section_title ?? 'About Shri Surat Kshatriya Samaj Trust',
        description: data.description ?? '',
        stats: Array.isArray(data.stats)
          ? data.stats.map((s, idx) => ({
              _id: s._id,
              value: Number(s.value ?? 0),
              suffix: s.suffix ?? '+',
              label: s.label ?? '',
              order: Number(s.order ?? idx + 1),
              status: Number(s.status ?? 1)
            }))
          : [],
        show_stats: data.show_stats !== undefined ? Boolean(data.show_stats) : true,
        principles_subtitle: data.principles_subtitle ?? 'About Our Practice',
        principles_title: data.principles_title ?? 'Our Guiding Principles – Mission, Vision & Values',
        principles: Array.isArray(data.principles)
          ? data.principles.map((p, idx) => ({
              _id: p._id,
              title: p.title ?? '',
              content: p.content ?? '',
              order: Number(p.order ?? idx + 1),
              status: Number(p.status ?? 1)
            }))
          : [],
        show_principles: data.show_principles !== undefined ? Boolean(data.show_principles) : true,
        status: Number(data.status ?? 1)
      })
      setExistingImage(data.image || '')
      setNewImageFile(null)
      setRemoveImage(false)
      setFieldErrors({})
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAboutUs()
  }, [fetchAboutUs])

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }))
    }
  }

  // Stats helpers
  const addStat = () => {
    setForm((prev) => ({
      ...prev,
      stats: [
        ...prev.stats,
        { value: 0, suffix: '+', label: '', order: prev.stats.length + 1, status: 1 }
      ]
    }))
  }

  const updateStat = (idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      stats: prev.stats.map((item, i) => (i === idx ? { ...item, [key]: value } : item))
    }))
  }

  const removeStat = (idx) => {
    setForm((prev) => ({
      ...prev,
      stats: prev.stats
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, order: i + 1 }))
    }))
  }

  const moveStat = (idx, direction) => {
    const target = idx + direction
    setForm((prev) => {
      if (target < 0 || target >= prev.stats.length) return prev
      const next = [...prev.stats]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return {
        ...prev,
        stats: next.map((item, i) => ({ ...item, order: i + 1 }))
      }
    })
  }

  // Principles helpers
  const addPrinciple = () => {
    setForm((prev) => ({
      ...prev,
      principles: [
        ...prev.principles,
        { title: '', content: '', order: prev.principles.length + 1, status: 1 }
      ]
    }))
  }

  const updatePrinciple = (idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      principles: prev.principles.map((item, i) => (i === idx ? { ...item, [key]: value } : item))
    }))
  }

  const removePrinciple = async (idx) => {
    const target = form.principles[idx]
    if (target?.title && !await confirm(`Remove tab "${target.title}"?`)) return
    setForm((prev) => ({
      ...prev,
      principles: prev.principles
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, order: i + 1 }))
    }))
  }

  const movePrinciple = (idx, direction) => {
    const target = idx + direction
    setForm((prev) => {
      if (target < 0 || target >= prev.principles.length) return prev
      const next = [...prev.principles]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return {
        ...prev,
        principles: next.map((item, i) => ({ ...item, order: i + 1 }))
      }
    })
  }

  const handleImageSelected = async (files) => {
    const file = files?.[0]
    if (!file) return
    const compressed = await compressImage(file, { maxWidth: 1400, maxHeight: 1200, quality: 0.85 })
    setNewImageFile(compressed)
    setRemoveImage(false)
  }

  const handleSave = async (e) => {
    if (e) e.preventDefault()

    const errors = {}
    if (!form.hero_title.trim()) errors.hero_title = 'Hero title is required'
    if (!form.section_title.trim()) errors.section_title = 'Section title is required'

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setActiveTab(errors.hero_title ? 'hero' : 'about')
      toast.error('Please fill required fields')
      return
    }

    const cleanedStats = form.stats
      .filter((s) => String(s.label || '').trim())
      .map((s, idx) => ({
        value: Number(s.value || 0),
        suffix: String(s.suffix ?? '+').trim(),
        label: String(s.label).trim(),
        order: Number(s.order ?? idx + 1),
        status: Number(s.status ?? 1)
      }))

    const cleanedPrinciples = form.principles
      .filter((p) => String(p.title || '').trim())
      .map((p, idx) => ({
        title: String(p.title).trim(),
        content: String(p.content || '').trim(),
        order: Number(p.order ?? idx + 1),
        status: Number(p.status ?? 1)
      }))

    setSaving(true)
    try {
      let res
      if (newImageFile) {
        const fd = new FormData()
        fd.append('hero_subtitle', form.hero_subtitle)
        fd.append('hero_title', form.hero_title)
        fd.append('hero_breadcrumb_label', form.hero_breadcrumb_label)
        fd.append('section_subtitle', form.section_subtitle)
        fd.append('section_title', form.section_title)
        fd.append('description', form.description)
        fd.append('stats', JSON.stringify(cleanedStats))
        fd.append('show_stats', String(form.show_stats))
        fd.append('principles_subtitle', form.principles_subtitle)
        fd.append('principles_title', form.principles_title)
        fd.append('principles', JSON.stringify(cleanedPrinciples))
        fd.append('show_principles', String(form.show_principles))
        fd.append('status', String(form.status))
        fd.append('image', newImageFile)
        res = await api.put(ABOUT_US_ENDPOINTS.UPDATE, fd)
      } else {
        const payload = {
          hero_subtitle: form.hero_subtitle,
          hero_title: form.hero_title,
          hero_breadcrumb_label: form.hero_breadcrumb_label,
          section_subtitle: form.section_subtitle,
          section_title: form.section_title,
          description: form.description,
          stats: cleanedStats,
          show_stats: form.show_stats,
          principles_subtitle: form.principles_subtitle,
          principles_title: form.principles_title,
          principles: cleanedPrinciples,
          show_principles: form.show_principles,
          status: form.status,
          ...(removeImage ? { remove_image: true } : {})
        }
        res = await api.put(ABOUT_US_ENDPOINTS.UPDATE, payload, {
          headers: { 'Content-Type': 'application/json' }
        })
      }

      const saved = res.data?.data || {}
      setExistingImage(saved.image || '')
      setNewImageFile(null)
      setRemoveImage(false)
      setForm((prev) => ({
        ...prev,
        stats: Array.isArray(saved.stats) ? saved.stats : cleanedStats,
        principles: Array.isArray(saved.principles) ? saved.principles : cleanedPrinciples
      }))
      toast.success('About Us page saved successfully')
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const imagePreviewUrl = newImageFile
    ? URL.createObjectURL(newImageFile)
    : !removeImage && existingImage
      ? assetUrl(existingImage)
      : ''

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
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-text leading-tight">About Kshatriya Samaj</h1>
            <p className="text-xs text-text-secondary mt-0.5">
              Manage all content, image, statistics counters, and Mission / Vision / Values tabs for the About Us page.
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
            href="/about-us"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-secondary hover:bg-border/50 px-3.5 py-2 text-xs font-semibold text-text transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Page</span>
          </a>

          <button
            type="button"
            onClick={fetchAboutUs}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-secondary px-3 py-2 text-xs font-semibold text-text-secondary transition-colors cursor-pointer"
            title="Reload from server"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reload</span>
          </button>

          <Button type="submit" isLoading={saving} icon={<Save className="w-4 h-4" />}>
            Save Changes
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 tab-scrollbar">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                active
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.key === 'stats' && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-surface-secondary text-text-secondary'}`}>
                  {form.stats.length}
                </span>
              )}
              {tab.key === 'principles' && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-surface-secondary text-text-secondary'}`}>
                  {form.principles.length}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Tab 1: Page Hero */}
      {activeTab === 'hero' && (
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-5">
          <div>
            <h2 className="text-base font-bold text-text">Page Banner / Hero Header</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Displayed at the top of the /about-us page with the Home breadcrumb link.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
                placeholder="About Us"
              />
              {fieldErrors.hero_title && (
                <p className="text-xs text-red-500 mt-1">{fieldErrors.hero_title}</p>
              )}
            </div>

            <div>
              <label className={labelCls}>Breadcrumb Label</label>
              <input
                type="text"
                className={inputCls}
                value={form.hero_breadcrumb_label}
                onChange={(e) => updateField('hero_breadcrumb_label', e.target.value)}
                placeholder="About Us"
              />
            </div>
          </div>

          {/* Live mini preview */}
          <div className="rounded-xl border border-dashed border-border bg-slate-50/70 dark:bg-surface-secondary/30 p-8 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[4px] text-[#eaa68b] mb-2">
              {form.hero_subtitle || 'What Do We'}
            </p>
            <h3 className="text-3xl font-serif text-[#363F4B] dark:text-text">
              {form.hero_title || 'About Us'}
            </h3>
            <p className="text-xs text-text-secondary mt-3">
              Home <span className="mx-1.5 opacity-50">/</span>
              <span className="font-semibold text-text">{form.hero_breadcrumb_label || form.hero_title || 'About Us'}</span>
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: About Section */}
      {activeTab === 'about' && (
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-6">
          <div>
            <h2 className="text-base font-bold text-text">About Trust Section Content</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              This section powers both the /about-us page and the About section on the Home page.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Image Column */}
            <div className="lg:col-span-5 space-y-2.5">
              <label className={`${labelCls} flex items-center gap-1.5`}>
                <ImageIcon className="w-3.5 h-3.5" /> Featured Image
              </label>
              <FileDropzone
                accept="image/*"
                onFilesSelected={handleImageSelected}
                label="Upload About Us Image"
                subLabel="JPG, PNG or WebP (recommended 800×600+)"
                className="min-h-[220px]"
                previews={
                  imagePreviewUrl
                    ? [
                        {
                          url: imagePreviewUrl,
                          onRemove: () => {
                            if (newImageFile) {
                              setNewImageFile(null)
                            } else {
                              setExistingImage('')
                              setRemoveImage(true)
                            }
                          }
                        }
                      ]
                    : []
                }
              />
              {!imagePreviewUrl && (
                <p className="text-[11px] text-text-secondary px-1">
                  No image uploaded. Upload an image above to display it in the About section.
                </p>
              )}
            </div>

            {/* Right Text Column */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Section Subtitle</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={form.section_subtitle}
                    onChange={(e) => updateField('section_subtitle', e.target.value)}
                    placeholder="About Me"
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Section Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className={`${inputCls} ${fieldErrors.section_title ? 'border-red-500' : ''}`}
                    value={form.section_title}
                    onChange={(e) => updateField('section_title', e.target.value)}
                    placeholder="About Shri Surat Kshatriya Samaj Trust"
                  />
                  {fieldErrors.section_title && (
                    <p className="text-xs text-red-500 mt-1">{fieldErrors.section_title}</p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold tracking-wide text-text-secondary">
                    Description Paragraphs
                  </label>
                  <span className="text-[11px] text-text-secondary">
                    Leave a blank line between paragraphs
                  </span>
                </div>
                <textarea
                  rows={10}
                  className={`${inputCls} leading-relaxed resize-y`}
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Write about Shri Surat Kshatriya Samaj Trust..."
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Stats */}
      {activeTab === 'stats' && (
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-text">Statistics Counters</h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Animated numbers displayed below the About section (e.g. 65250+ Number of Members).
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={form.show_stats}
                onChange={(checked) => updateField('show_stats', checked)}
                activeLabel="Section Visible"
                inactiveLabel="Section Hidden"
              />
              <Button type="button" onClick={addStat} icon={<Plus className="w-4 h-4" />}>
                Add Counter
              </Button>
            </div>
          </div>

          {form.stats.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
              No statistics counters added yet. Click &quot;Add Counter&quot; to add one.
            </div>
          ) : (
            <div className="space-y-3">
              {form.stats.map((stat, idx) => (
                <div
                  key={stat._id || `stat-${idx}`}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-4 rounded-xl bg-surface-secondary/40 border border-border"
                >
                  <div className="md:col-span-3">
                    <label className={labelCls}>Count Value</label>
                    <input
                      type="number"
                      className={inputCls}
                      value={stat.value}
                      onChange={(e) => updateStat(idx, 'value', e.target.value)}
                      placeholder="65250"
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label className={labelCls}>Suffix</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={stat.suffix}
                      onChange={(e) => updateStat(idx, 'suffix', e.target.value)}
                      placeholder="+"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className={labelCls}>Label</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={stat.label}
                      onChange={(e) => updateStat(idx, 'label', e.target.value)}
                      placeholder="Number of Members"
                    />
                  </div>
                  <div className="md:col-span-2 flex items-center justify-center md:justify-start">
                    <Switch
                      label="Status"
                      checked={Number(stat.status ?? 1) === 1}
                      onChange={(checked) => updateStat(idx, 'status', checked ? 1 : 0)}
                    />
                  </div>
                  <div className="md:col-span-2 flex items-center justify-end gap-1.5 pb-0.5">
                    <button
                      type="button"
                      onClick={() => moveStat(idx, -1)}
                      disabled={idx === 0}
                      className="p-2 rounded-lg border border-border bg-surface text-text-secondary hover:text-text disabled:opacity-35 cursor-pointer"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStat(idx, 1)}
                      disabled={idx === form.stats.length - 1}
                      className="p-2 rounded-lg border border-border bg-surface text-text-secondary hover:text-text disabled:opacity-35 cursor-pointer"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStat(idx)}
                      className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                      title="Delete counter"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Guiding Principles */}
      {activeTab === 'principles' && (
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-text">Guiding Principles (Mission, Vision & Values)</h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Interactive tabs shown at the bottom of the /about-us page. Add, edit, reorder, or hide any tab.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={form.show_principles}
                onChange={(checked) => updateField('show_principles', checked)}
                activeLabel="Section Visible"
                inactiveLabel="Section Hidden"
              />
              <Button type="button" onClick={addPrinciple} icon={<Plus className="w-4 h-4" />}>
                Add Tab
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-border">
            <div>
              <label className={labelCls}>Section Subtitle</label>
              <input
                type="text"
                className={inputCls}
                value={form.principles_subtitle}
                onChange={(e) => updateField('principles_subtitle', e.target.value)}
                placeholder="About Our Practice"
              />
            </div>
            <div>
              <label className={labelCls}>Section Heading</label>
              <input
                type="text"
                className={inputCls}
                value={form.principles_title}
                onChange={(e) => updateField('principles_title', e.target.value)}
                placeholder="Our Guiding Principles – Mission, Vision & Values"
              />
            </div>
          </div>

          {form.principles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
              No guiding principle tabs added yet. Click &quot;Add Tab&quot; to add Mission, Vision, or Values.
            </div>
          ) : (
            <div className="space-y-4">
              {form.principles.map((item, idx) => (
                <div
                  key={item._id || `principle-${idx}`}
                  className="p-4 rounded-xl bg-surface-secondary/40 border border-border space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <label className={labelCls}>Tab Title #{idx + 1}</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={item.title}
                        onChange={(e) => updatePrinciple(idx, 'title', e.target.value)}
                        placeholder="Our Mission"
                      />
                    </div>
                    <div className="flex items-end gap-2 pt-2 sm:pt-5">
                      <Switch
                        checked={Number(item.status ?? 1) === 1}
                        onChange={(checked) => updatePrinciple(idx, 'status', checked ? 1 : 0)}
                      />
                      <button
                        type="button"
                        onClick={() => movePrinciple(idx, -1)}
                        disabled={idx === 0}
                        className="p-2 rounded-lg border border-border bg-surface text-text-secondary hover:text-text disabled:opacity-35 cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePrinciple(idx, 1)}
                        disabled={idx === form.principles.length - 1}
                        className="p-2 rounded-lg border border-border bg-surface text-text-secondary hover:text-text disabled:opacity-35 cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePrinciple(idx)}
                        className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                        title="Delete tab"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Tab Content</label>
                    <textarea
                      rows={3}
                      className={`${inputCls} leading-relaxed resize-y`}
                      value={item.content}
                      onChange={(e) => updatePrinciple(idx, 'content', e.target.value)}
                      placeholder="Write the mission, vision, or values statement..."
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </form>
  )
}
