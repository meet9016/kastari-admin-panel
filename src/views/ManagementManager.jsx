'use client'

import React, { useCallback, useEffect, useState } from 'react'
import {
  Users, Plus, Edit2, Trash2, ExternalLink, Save, LayoutTemplate, ChevronDown, ChevronUp
} from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import { MANAGEMENT_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import { compressImage } from '../lib/imageCompressor'
import Modal from '../components/Modal'
import Button from '../components/common/Button'
import Switch from '../components/common/Switch'
import Table from '../components/common/Table'
import SearchInput from '../components/common/SearchInput'
import FileDropzone from '../components/common/FileDropzone'
import useDebounce from '../hooks/useDebounce'

const CATEGORIES = [
  {
    key: 'trustee-and-ex-president',
    label: 'Trustee & EX-President',
    publicPath: '/trustee-and-ex-president',
    designationSuggestions: ['President', 'Vice President', 'Trustee', 'Ex-President', 'EX-President']
  },
  {
    key: 'managing-committee',
    label: 'Managing Committee',
    publicPath: '/managing-committee',
    designationSuggestions: ['Managing Committee', 'Secretary', 'Joint Secretary', 'Treasurer']
  }
]

const getInitials = (name = '') => {
  const cleaned = String(name)
    .replace(/^(late\.?|shri|smt\.?|mr\.?|mrs\.?|dr\.?)\s+/i, '')
    .trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'M'
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

const inputCls =
  'w-full px-3.5 py-2.5 bg-input-bg text-text border border-border rounded-xl text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all'

const labelCls = 'block text-xs font-semibold tracking-wide text-text-secondary mb-1.5'

const emptyMemberForm = (category = 'trustee-and-ex-president', order = 1) => ({
  category,
  name: '',
  designation: category === 'managing-committee' ? 'Managing Committee' : 'Trustee',
  order,
  status: 1,
  image: null,
  remove_image: false
})

export default function ManagementManager() {
  const [activeCategory, setActiveCategory] = useState('trustee-and-ex-president')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [savingMember, setSavingMember] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [statusFilter, setStatusFilter] = useState('')

  // Page header config state
  const [showPageSettings, setShowPageSettings] = useState(false)
  const [pageLoading, setPageLoading] = useState(false)
  const [savingPage, setSavingPage] = useState(false)
  const [pageForm, setPageForm] = useState({
    hero_subtitle: 'Management',
    hero_title: 'Trustee & EX-President',
    hero_breadcrumb_label: 'Trustee & EX-President',
    status: 1
  })

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [existingImage, setExistingImage] = useState('')
  const [formData, setFormData] = useState(emptyMemberForm())
  const [fieldErrors, setFieldErrors] = useState({})

  const currentCat = CATEGORIES.find((c) => c.key === activeCategory) || CATEGORIES[0]

  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(MANAGEMENT_ENDPOINTS.GET_LIST, {
        params: {
          category: activeCategory,
          search: debouncedSearch,
          status: statusFilter,
          limit: 200
        }
      })
      setRows(Array.isArray(res.data?.data) ? res.data.data : [])
    } catch (_) {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [activeCategory, debouncedSearch, statusFilter])

  const fetchPageConfig = useCallback(async () => {
    try {
      setPageLoading(true)
      const res = await api.get(MANAGEMENT_ENDPOINTS.GET_PAGE(activeCategory))
      const data = res.data?.data || {}
      setPageForm({
        hero_subtitle: data.hero_subtitle ?? 'Management',
        hero_title: data.hero_title ?? currentCat.label,
        hero_breadcrumb_label: data.hero_breadcrumb_label ?? currentCat.label,
        status: Number(data.status ?? 1)
      })
    } catch (_) {
    } finally {
      setPageLoading(false)
    }
  }, [activeCategory, currentCat.label])

  useEffect(() => {
    fetchMembers()
  }, [fetchMembers])

  useEffect(() => {
    fetchPageConfig()
  }, [fetchPageConfig])

  const handleSavePageConfig = async (e) => {
    e.preventDefault()
    if (!pageForm.hero_title.trim()) {
      toast.error('Page title is required')
      return
    }
    setSavingPage(true)
    try {
      await api.put(MANAGEMENT_ENDPOINTS.UPDATE_PAGE(activeCategory), pageForm, {
        headers: { 'Content-Type': 'application/json' }
      })
      toast.success('Page header saved')
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {
    } finally {
      setSavingPage(false)
    }
  }

  const openCreate = () => {
    setSelectedId('')
    setExistingImage('')
    setFormData(emptyMemberForm(activeCategory, rows.length + 1))
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const openEdit = (row) => {
    setSelectedId(row.id || row._id)
    setExistingImage(row.image || '')
    setFormData({
      category: row.category || activeCategory,
      name: row.name || '',
      designation: row.designation || '',
      order: Number(row.order ?? 0),
      status: Number(row.status ?? 1),
      image: null,
      remove_image: false
    })
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const handleDelete = async (row) => {
    const id = row.id || row._id
    if (!id) return
    if (!await confirm(`Delete "${row.name}"?`)) return
    try {
      await api.delete(MANAGEMENT_ENDPOINTS.DELETE(id))
      toast.success('Member deleted')
      fetchMembers()
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {}
  }

  const handleToggleStatus = async (row) => {
    const id = row.id || row._id
    const newStatus = Number(row.status) === 1 ? 0 : 1
    setRows((prev) => prev.map((r) => ((r.id || r._id) === id ? { ...r, status: newStatus } : r)))
    try {
      await api.put(
        MANAGEMENT_ENDPOINTS.UPDATE(id),
        { status: newStatus },
        { headers: { 'Content-Type': 'application/json' } }
      )
      toast.success('Status updated')
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {
      fetchMembers()
    }
  }

  const handleImageSelected = async (files) => {
    const file = files?.[0]
    if (!file) return
    const compressed = await compressImage(file, { maxWidth: 800, maxHeight: 800, quality: 0.85 })
    setFormData((prev) => ({ ...prev, image: compressed, remove_image: false }))
  }

  const handleSaveMember = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      setFieldErrors({ name: 'Member name is required' })
      return
    }

    setSavingMember(true)
    try {
      if (formData.image) {
        const fd = new FormData()
        fd.append('category', formData.category)
        fd.append('name', formData.name.trim())
        fd.append('designation', formData.designation.trim())
        fd.append('order', String(formData.order ?? 0))
        fd.append('status', String(formData.status ?? 1))
        fd.append('image', formData.image)
        if (selectedId) {
          await api.put(MANAGEMENT_ENDPOINTS.UPDATE(selectedId), fd)
        } else {
          await api.post(MANAGEMENT_ENDPOINTS.CREATE, fd)
        }
      } else {
        const payload = {
          category: formData.category,
          name: formData.name.trim(),
          designation: formData.designation.trim(),
          order: Number(formData.order ?? 0),
          status: Number(formData.status ?? 1),
          ...(formData.remove_image ? { remove_image: true } : {})
        }
        if (selectedId) {
          await api.put(MANAGEMENT_ENDPOINTS.UPDATE(selectedId), payload, {
            headers: { 'Content-Type': 'application/json' }
          })
        } else {
          await api.post(MANAGEMENT_ENDPOINTS.CREATE, payload, {
            headers: { 'Content-Type': 'application/json' }
          })
        }
      }

      toast.success(selectedId ? 'Member updated successfully' : 'Member added successfully')
      setIsModalOpen(false)
      fetchMembers()
      window.dispatchEvent(new Event('web-theme-updated'))
    } catch (_) {
    } finally {
      setSavingMember(false)
    }
  }

  const modalPreviewUrl = formData.image
    ? URL.createObjectURL(formData.image)
    : !formData.remove_image && existingImage
      ? assetUrl(existingImage)
      : ''

  const columns = [
    {
      key: 'member',
      header: 'Member',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          {row.image ? (
            <img
              src={assetUrl(row.image)}
              alt={row.name}
              className="w-11 h-11 rounded-full object-cover border border-border shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center border border-primary/20 shrink-0">
              {getInitials(row.name)}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text truncate">{row.name}</p>
            <p className="text-xs text-text-secondary truncate">{row.designation || '-'}</p>
          </div>
        </div>
      )
    },
    {
      key: 'designation',
      header: 'Designation',
      render: (row) => (
        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-surface-secondary text-text border border-border">
          {row.designation || '-'}
        </span>
      )
    },
    {
      key: 'order',
      header: 'Order',
      render: (row) => <span className="text-sm font-medium text-text-secondary">{Number(row.order ?? 0)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Switch
          checked={Number(row.status) === 1}
          onChange={() => handleToggleStatus(row)}
          activeLabel="Active"
          inactiveLabel="Hidden"
        />
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="p-2 rounded-lg border border-border bg-surface text-text-secondary hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
            title="Edit member"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row)}
            className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
            title="Delete member"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ]

  return (
    <div className="space-y-6 pb-10">
      {/* Header Card */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface rounded-2xl border border-border p-5 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-text leading-tight">Management</h1>
            <p className="text-xs text-text-secondary mt-0.5">
              Manage Trustee & EX-President and Managing Committee members and page headers dynamically.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={currentCat.publicPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-secondary hover:bg-border/50 px-3.5 py-2 text-xs font-semibold text-text transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View {currentCat.label}</span>
          </a>

          <Button type="button" onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
            Add Member
          </Button>
        </div>
      </div>

      {/* Category Switch Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat.key
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => {
                setActiveCategory(cat.key)
                setSearch('')
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                active
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>{cat.label}</span>
            </button>
          )
        })}
      </div>

      {/* Collapsible Page Banner Settings */}
      <div className="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPageSettings((prev) => !prev)}
          className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-surface-secondary/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <LayoutTemplate className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold text-text">
              Page Banner Settings — {currentCat.label}
            </span>
          </div>
          {showPageSettings ? (
            <ChevronUp className="w-4 h-4 text-text-secondary" />
          ) : (
            <ChevronDown className="w-4 h-4 text-text-secondary" />
          )}
        </button>

        {showPageSettings && (
          <form onSubmit={handleSavePageConfig} className="p-5 border-t border-border space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Hero Subtitle</label>
                <input
                  type="text"
                  className={inputCls}
                  disabled={pageLoading}
                  value={pageForm.hero_subtitle}
                  onChange={(e) => setPageForm((p) => ({ ...p, hero_subtitle: e.target.value }))}
                  placeholder="Management"
                />
              </div>
              <div>
                <label className={labelCls}>Hero Title</label>
                <input
                  type="text"
                  className={inputCls}
                  disabled={pageLoading}
                  value={pageForm.hero_title}
                  onChange={(e) => setPageForm((p) => ({ ...p, hero_title: e.target.value }))}
                  placeholder={currentCat.label}
                />
              </div>
              <div>
                <label className={labelCls}>Breadcrumb Label</label>
                <input
                  type="text"
                  className={inputCls}
                  disabled={pageLoading}
                  value={pageForm.hero_breadcrumb_label}
                  onChange={(e) => setPageForm((p) => ({ ...p, hero_breadcrumb_label: e.target.value }))}
                  placeholder={currentCat.label}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Switch
                checked={Number(pageForm.status) === 1}
                onChange={(checked) => setPageForm((p) => ({ ...p, status: checked ? 1 : 0 }))}
                activeLabel="Page Live"
                inactiveLabel="Page Hidden"
              />
              <Button type="submit" isLoading={savingPage} icon={<Save className="w-4 h-4" />}>
                Save Page Header
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Filters & Members Table */}
      <div className="bg-surface rounded-2xl border border-border p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:w-80">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${currentCat.label}...`}
            />
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-input-bg text-text border border-border rounded-xl text-xs font-semibold outline-none focus:border-primary/60"
            >
              <option value="">All Status</option>
              <option value="1">Active Only</option>
              <option value="0">Hidden Only</option>
            </select>
            <span className="text-xs font-semibold text-text-secondary whitespace-nowrap">
              {rows.length} {rows.length === 1 ? 'member' : 'members'}
            </span>
          </div>
        </div>

        <Table
          columns={columns}
          data={rows}
          loading={loading}
          showSkeleton
          emptyState={
            <div className="py-10 text-center text-sm text-text-secondary">
              No members found in {currentCat.label}. Click &quot;Add Member&quot; to add one.
            </div>
          }
        />
      </div>

      {/* Add / Edit Member Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedId ? 'Edit Management Member' : 'Add Management Member'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveMember} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                className={inputCls}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls}>Display Order</label>
              <input
                type="number"
                value={formData.order}
                onChange={(e) => setFormData((p) => ({ ...p, order: e.target.value }))}
                className={inputCls}
                placeholder="1"
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => {
                setFormData((p) => ({ ...p, name: e.target.value }))
                if (fieldErrors.name) setFieldErrors({})
              }}
              className={`${inputCls} ${fieldErrors.name ? 'border-red-500' : ''}`}
              placeholder="e.g. Rajnikant Surajram Bachkaniwala"
            />
            {fieldErrors.name && <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>}
          </div>

          <div>
            <label className={labelCls}>Designation</label>
            <input
              type="text"
              list="mgmt-designation-options"
              value={formData.designation}
              onChange={(e) => setFormData((p) => ({ ...p, designation: e.target.value }))}
              className={inputCls}
              placeholder="e.g. Trustee, President, Ex-President"
            />
            <datalist id="mgmt-designation-options">
              {currentCat.designationSuggestions.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>

          <div>
            <label className={labelCls}>Member Photo (Optional)</label>
            <FileDropzone
              accept="image/*"
              onFilesSelected={handleImageSelected}
              label="Upload Member Photo"
              subLabel="Square portrait photo works best (JPG, PNG, WebP)"
              previews={
                modalPreviewUrl
                  ? [
                      {
                        url: modalPreviewUrl,
                        onRemove: () => {
                          if (formData.image) {
                            setFormData((p) => ({ ...p, image: null }))
                          } else {
                            setExistingImage('')
                            setFormData((p) => ({ ...p, remove_image: true }))
                          }
                        }
                      }
                    ]
                  : []
              }
            />
            {!modalPreviewUrl && (
              <p className="text-[11px] text-text-secondary mt-1.5">
                If no photo is uploaded, a clean initials badge is displayed automatically.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <Switch
              checked={Number(formData.status) === 1}
              onChange={(checked) => setFormData((p) => ({ ...p, status: checked ? 1 : 0 }))}
              activeLabel="Active"
              inactiveLabel="Hidden"
            />

            <div className="flex items-center gap-2.5">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={savingMember} icon={<Save className="w-4 h-4" />}>
                {selectedId ? 'Update Member' : 'Add Member'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
