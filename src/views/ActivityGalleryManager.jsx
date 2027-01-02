'use client'

import React, { useCallback, useEffect, useState } from 'react'
import {
  Image as ImageIcon, Plus, Edit2, Trash2, ExternalLink, Save, LayoutTemplate, ChevronDown, ChevronUp
} from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import { ACTIVITY_PAGE_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import { compressImage } from '../lib/imageCompressor'
import Modal from '../components/Modal'
import Button from '../components/common/Button'
import Switch from '../components/common/Switch'
import FileDropzone from '../components/common/FileDropzone'
import Loader from '../components/common/Loader'

const inputCls =
  'w-full px-3.5 py-2.5 bg-input-bg text-text border border-border rounded-xl text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all'

const labelCls = 'block text-xs font-semibold tracking-wide text-text-secondary mb-1.5'

const KNOWN_PUBLIC_ROUTES = new Set([
  'samuh-lagan',
  'digital-x-ray-machine',
  'free-eye-checkup',
  'vidhyarthi-utkarsh-yojna',
  'garden'
])

const getPublicUrlForSlug = (slug) =>
  KNOWN_PUBLIC_ROUTES.has(slug) ? `/${slug}` : `/activities/${slug}`

export default function ActivityGalleryManager() {
  const [pages, setPages] = useState([])
  const [activeSlug, setActiveSlug] = useState('samuh-lagan')
  const [loading, setLoading] = useState(true)
  const [savingMeta, setSavingMeta] = useState(false)
  const [savingItem, setSavingItem] = useState(false)
  const [showMeta, setShowMeta] = useState(false)

  const [metaForm, setMetaForm] = useState({
    hero_subtitle: 'Activities',
    hero_title: '',
    hero_breadcrumb_label: '',
    description: '',
    status: 1
  })

  // Photo modal
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItemId, setEditingItemId] = useState('')
  const [existingImage, setExistingImage] = useState('')
  const [photoForm, setPhotoForm] = useState({
    title: '',
    order: 1,
    status: 1,
    image: null
  })

  const fetchPages = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(ACTIVITY_PAGE_ENDPOINTS.GET_LIST)
      const list = Array.isArray(res.data?.data) ? res.data.data : []
      setPages(list)
      if (list.length > 0 && !list.some((p) => p.slug === activeSlug)) {
        setActiveSlug(list[0].slug)
      }
    } catch (_) {
      setPages([])
    } finally {
      setLoading(false)
    }
  }, [activeSlug])

  useEffect(() => {
    fetchPages()
  }, [fetchPages])

  const activePage = pages.find((p) => p.slug === activeSlug) || pages[0] || null

  useEffect(() => {
    if (!activePage) return
    setMetaForm({
      hero_subtitle: activePage.hero_subtitle ?? 'Activities',
      hero_title: activePage.hero_title ?? '',
      hero_breadcrumb_label: activePage.hero_breadcrumb_label ?? activePage.hero_title ?? '',
      description: activePage.description ?? '',
      status: Number(activePage.status ?? 1)
    })
  }, [activePage])

  const replacePageInState = (updated) => {
    if (!updated?.slug) return
    setPages((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)))
  }

  const handleSaveMeta = async (e) => {
    e.preventDefault()
    if (!activePage) return
    if (!metaForm.hero_title.trim()) {
      toast.error('Page title is required')
      return
    }
    setSavingMeta(true)
    try {
      const res = await api.put(ACTIVITY_PAGE_ENDPOINTS.SAVE_META(activePage.slug), metaForm, {
        headers: { 'Content-Type': 'application/json' }
      })
      replacePageInState(res.data?.data)
      toast.success('Page header updated')
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {
    } finally {
      setSavingMeta(false)
    }
  }

  const openAddPhoto = () => {
    if (!activePage) return
    setEditingItemId('')
    setExistingImage('')
    setPhotoForm({
      title: activePage.hero_title || '',
      order: (activePage.items?.length || 0) + 1,
      status: 1,
      image: null
    })
    setIsModalOpen(true)
  }

  const openEditPhoto = (item) => {
    setEditingItemId(item._id)
    setExistingImage(item.image || '')
    setPhotoForm({
      title: item.title || '',
      order: Number(item.order ?? 1),
      status: Number(item.status ?? 1),
      image: null
    })
    setIsModalOpen(true)
  }

  const handleImageSelected = async (files) => {
    const file = files?.[0]
    if (!file) return
    const compressed = await compressImage(file, { maxWidth: 1400, maxHeight: 1200, quality: 0.85 })
    setPhotoForm((prev) => ({ ...prev, image: compressed }))
  }

  const handleSavePhoto = async (e) => {
    e.preventDefault()
    if (!activePage) return
    if (!editingItemId && !photoForm.image) {
      toast.error('Please select a photo to upload')
      return
    }

    setSavingItem(true)
    try {
      const fd = new FormData()
      fd.append('title', photoForm.title.trim())
      fd.append('order', String(Number(photoForm.order || 0)))
      fd.append('status', String(Number(photoForm.status ?? 1)))
      if (photoForm.image instanceof File) {
        fd.append('image', photoForm.image)
      }

      const res = editingItemId
        ? await api.put(ACTIVITY_PAGE_ENDPOINTS.UPDATE_ITEM(activePage.slug, editingItemId), fd)
        : await api.post(ACTIVITY_PAGE_ENDPOINTS.ADD_ITEM(activePage.slug), fd)

      replacePageInState(res.data?.data)
      toast.success(editingItemId ? 'Photo updated' : 'Photo added')
      setIsModalOpen(false)
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {
    } finally {
      setSavingItem(false)
    }
  }

  const handleToggleItemStatus = async (item) => {
    if (!activePage) return
    const newStatus = Number(item.status ?? 1) === 1 ? 0 : 1
    try {
      const res = await api.put(
        ACTIVITY_PAGE_ENDPOINTS.UPDATE_ITEM(activePage.slug, item._id),
        { status: newStatus },
        { headers: { 'Content-Type': 'application/json' } }
      )
      replacePageInState(res.data?.data)
      toast.success('Photo status updated')
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {}
  }

  const handleDeleteItem = async (item) => {
    if (!activePage) return
    if (!await confirm(`Delete photo "${item.title || 'this photo'}"?`)) return
    try {
      const res = await api.delete(ACTIVITY_PAGE_ENDPOINTS.DELETE_ITEM(activePage.slug, item._id))
      replacePageInState(res.data?.data)
      toast.success('Photo deleted')
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {}
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader />
      </div>
    )
  }

  const items = Array.isArray(activePage?.items) ? activePage.items : []
  const previewUrl = photoForm.image
    ? URL.createObjectURL(photoForm.image)
    : existingImage
      ? assetUrl(existingImage)
      : ''

  return (
    <div className="space-y-5">
      {/* Sub-menu page switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {pages.map((p) => {
            const active = activePage?.slug === p.slug
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => setActiveSlug(p.slug)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{p.hero_title}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-surface-secondary text-text-secondary'}`}>
                  {p.items?.length || 0}
                </span>
              </button>
            )
          })}
        </div>

        {activePage && (
          <div className="flex items-center gap-2.5">
            <a
              href={getPublicUrlForSlug(activePage.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-secondary hover:bg-border/50 px-3.5 py-2 text-xs font-semibold text-text transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Page</span>
            </a>
            <Button type="button" onClick={openAddPhoto} icon={<Plus className="w-4 h-4" />}>
              Add Photo
            </Button>
          </div>
        )}
      </div>

      {/* Collapsible Page Banner Settings */}
      {activePage && (
        <div className="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMeta((prev) => !prev)}
            className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-surface-secondary/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <LayoutTemplate className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-text">
                Page Header Settings — {activePage.hero_title}
              </span>
            </div>
            {showMeta ? <ChevronUp className="w-4 h-4 text-text-secondary" /> : <ChevronDown className="w-4 h-4 text-text-secondary" />}
          </button>

          {showMeta && (
            <form onSubmit={handleSaveMeta} className="p-5 border-t border-border space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Hero Subtitle</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={metaForm.hero_subtitle}
                    onChange={(e) => setMetaForm((p) => ({ ...p, hero_subtitle: e.target.value }))}
                    placeholder="Activities"
                  />
                </div>
                <div>
                  <label className={labelCls}>Hero Title</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={metaForm.hero_title}
                    onChange={(e) => setMetaForm((p) => ({ ...p, hero_title: e.target.value }))}
                    placeholder="Samuh Lagan"
                  />
                </div>
                <div>
                  <label className={labelCls}>Breadcrumb Label</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={metaForm.hero_breadcrumb_label}
                    onChange={(e) => setMetaForm((p) => ({ ...p, hero_breadcrumb_label: e.target.value }))}
                    placeholder="Samuh Lagan"
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Optional Short Description</label>
                <textarea
                  rows={2}
                  className={`${inputCls} resize-y`}
                  value={metaForm.description}
                  onChange={(e) => setMetaForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Optional intro shown above the photo gallery..."
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Switch
                  checked={Number(metaForm.status) === 1}
                  onChange={(checked) => setMetaForm((p) => ({ ...p, status: checked ? 1 : 0 }))}
                  activeLabel="Page Live"
                  inactiveLabel="Page Hidden"
                />
                <Button type="submit" isLoading={savingMeta} icon={<Save className="w-4 h-4" />}>
                  Save Page Header
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Photo Grid */}
      <div className="bg-surface rounded-2xl border border-border p-5 shadow-sm">
        {items.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-border rounded-xl text-sm text-text-secondary">
            No photos uploaded for {activePage?.hero_title}. Click &quot;Add Photo&quot; to upload one.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) => (
              <div
                key={item._id}
                className="rounded-xl border border-border bg-surface-secondary/30 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={assetUrl(item.image)}
                    alt={item.title || activePage?.hero_title}
                    className={`w-full h-full object-cover ${Number(item.status ?? 1) === 0 ? 'opacity-45 grayscale' : ''}`}
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/60 text-white text-[11px] font-bold">
                    #{item.order ?? 0}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text truncate">
                      {item.title || activePage?.hero_title}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Switch
                      showText={false}
                      checked={Number(item.status ?? 1) === 1}
                      onChange={() => handleToggleItemStatus(item)}
                    />
                    <button
                      type="button"
                      onClick={() => openEditPhoto(item)}
                      className="p-1.5 rounded-lg border border-border bg-surface text-text-secondary hover:text-primary cursor-pointer"
                      title="Edit photo"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item)}
                      className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                      title="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Photo Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItemId ? 'Edit Gallery Photo' : `Add Photo — ${activePage?.hero_title || ''}`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSavePhoto} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Title / Caption</label>
              <input
                type="text"
                className={inputCls}
                value={photoForm.title}
                onChange={(e) => setPhotoForm((p) => ({ ...p, title: e.target.value }))}
                placeholder={activePage?.hero_title || 'Title'}
              />
            </div>
            <div>
              <label className={labelCls}>Display Order</label>
              <input
                type="number"
                className={inputCls}
                value={photoForm.order}
                onChange={(e) => setPhotoForm((p) => ({ ...p, order: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Photo Image {!editingItemId && <span className="text-red-500">*</span>}</label>
            <FileDropzone
              accept="image/*"
              onFilesSelected={handleImageSelected}
              label="Upload Gallery Photo"
              subLabel="JPG, PNG or WebP"
              previews={
                previewUrl
                  ? [
                      {
                        url: previewUrl,
                        onRemove: () => {
                          if (photoForm.image) {
                            setPhotoForm((p) => ({ ...p, image: null }))
                          } else {
                            setExistingImage('')
                          }
                        }
                      }
                    ]
                  : []
              }
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <Switch
              checked={Number(photoForm.status) === 1}
              onChange={(checked) => setPhotoForm((p) => ({ ...p, status: checked ? 1 : 0 }))}
              activeLabel="Active"
              inactiveLabel="Hidden"
            />
            <div className="flex items-center gap-2.5">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={savingItem} icon={<Save className="w-4 h-4" />}>
                {editingItemId ? 'Update Photo' : 'Add Photo'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
