'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Newspaper, Plus, Edit2, Trash2, ImageOff } from 'lucide-react'
import api, { assetUrl, formatDate } from '../lib/api'
import { NEWS_EVENT_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import Modal from '../components/Modal'
import Input from '../components/common/Input'
import Button from '../components/common/Button'
import Switch from '../components/common/Switch'
import Table from '../components/common/Table'
import SearchInput from '../components/common/SearchInput'
import FilterPopover from '../components/common/FilterPopover'
import Select from '../components/common/Select'
import DateTimePicker from '../components/common/DateTimePicker'
import FileDropzone from '../components/common/FileDropzone'
import Tooltip from '../components/common/Tooltip'
import useDebounce from '../hooks/useDebounce'

const toDateTimeLocal = (value) => {
  if (!value) return ''
  const d = new Date(value)
  if (isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const emptyForm = {
  title: '',
  category: 'News',
  date: toDateTimeLocal(new Date()),
  location: '',
  description: '',
  order: 0,
  status: 1,
  image: null,
  remove_image: false
}

export default function NewsEvents() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [filters, setFilters] = useState({ status: '', category: '' })
  const [draftFilters, setDraftFilters] = useState({ status: '', category: '' })
  const [showFilters, setShowFilters] = useState(false)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [existingImage, setExistingImage] = useState('')
  const [formData, setFormData] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [selectedIds, setSelectedIds] = useState([])

  const fetchNewsEvents = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(NEWS_EVENT_ENDPOINTS.GET_LIST, {
        params: {
          search: debouncedSearch,
          status: filters.status,
          category: filters.category,
          limit: 100
        }
      })
      setRows(Array.isArray(res.data?.data) ? res.data.data : [])
    } catch (_) {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, filters.status, filters.category])

  useEffect(() => {
    fetchNewsEvents()
  }, [fetchNewsEvents])

  const openCreate = () => {
    setSelectedId('')
    setExistingImage('')
    setFormData({ ...emptyForm, date: toDateTimeLocal(new Date()), order: rows.length + 1 })
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const openEdit = (row) => {
    setSelectedId(row.id || row._id)
    setExistingImage(row.image || '')
    setFormData({
      title: row.title || '',
      category: row.category || 'News',
      date: toDateTimeLocal(row.date || row.createdAt || new Date()),
      location: row.location || '',
      description: row.description || '',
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
    if (!await confirm(`Delete "${row.title}"?`)) return
    try {
      await api.delete(NEWS_EVENT_ENDPOINTS.DELETE(id))
      toast.success('Item deleted')
      setSelectedIds((prev) => prev.filter((item) => item !== String(id)))
      fetchNewsEvents()
    } catch (_) {}
  }

  const handleBulkDelete = async (ids = []) => {
    if (!ids.length) return
    if (!await confirm(`Delete ${ids.length} selected item(s)?`)) return
    try {
      await Promise.all(ids.map((id) => api.delete(NEWS_EVENT_ENDPOINTS.DELETE(id))))
      toast.success(`${ids.length} item(s) deleted`)
      setSelectedIds([])
      fetchNewsEvents()
    } catch (_) {
      fetchNewsEvents()
    }
  }

  const handleToggleStatus = async (row) => {
    const id = row.id || row._id
    const newStatus = Number(row.status) === 1 ? 0 : 1
    setRows((prev) => prev.map((r) => ((r.id || r._id) === id ? { ...r, status: newStatus } : r)))
    try {
      await api.put(NEWS_EVENT_ENDPOINTS.UPDATE(id), { status: newStatus }, { headers: { 'Content-Type': 'application/json' } })
      toast.success('Status updated')
    } catch (_) {
      fetchNewsEvents()
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      setFieldErrors({ title: 'Title is required' })
      return
    }

    setSaving(true)
    setFieldErrors({})
    try {
      const payload = new FormData()
      payload.append('title', formData.title.trim())
      payload.append('category', formData.category || 'News')
      if (formData.date) payload.append('date', formData.date)
      payload.append('location', formData.location.trim())
      payload.append('description', formData.description.trim())
      payload.append('order', String(Number(formData.order || 0)))
      payload.append('status', String(Number(formData.status ?? 1)))
      if (formData.image instanceof File) {
        payload.append('image', formData.image)
      }
      if (formData.remove_image) {
        payload.append('remove_image', 'true')
      }

      if (selectedId) {
        await api.put(NEWS_EVENT_ENDPOINTS.UPDATE(selectedId), payload)
      } else {
        await api.post(NEWS_EVENT_ENDPOINTS.CREATE, payload)
      }

      toast.success('News & Event saved successfully')
      setIsModalOpen(false)
      fetchNewsEvents()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 animate-slide-up text-text">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Latest News &amp; Events</h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Manage articles, announcements, and events displayed in the &quot;Latest News &amp; Events&quot; section.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SearchInput
            placeholder="Search news & events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
          />
          <FilterPopover
            isOpen={showFilters}
            onToggle={() => {
              setDraftFilters(filters)
              setShowFilters(!showFilters)
            }}
            onClose={() => setShowFilters(false)}
            activeCount={(filters.status ? 1 : 0) + (filters.category ? 1 : 0)}
            onClear={() => {
              setDraftFilters({ status: '', category: '' })
              setFilters({ status: '', category: '' })
              setShowFilters(false)
            }}
            onApply={() => {
              setFilters(draftFilters)
              setShowFilters(false)
            }}
          >
            <div className="space-y-3">
              <Select
                label="Category"
                value={draftFilters.category}
                onChange={(val) => setDraftFilters((prev) => ({ ...prev, category: val }))}
                searchable={false}
                options={[
                  { label: 'All Categories', value: '' },
                  { label: 'News', value: 'News' },
                  { label: 'Event', value: 'Event' },
                  { label: 'Announcement', value: 'Announcement' }
                ]}
              />
              <Select
                label="Status"
                value={draftFilters.status}
                onChange={(val) => setDraftFilters((prev) => ({ ...prev, status: val }))}
                searchable={false}
                options={[
                  { label: 'All Status', value: '' },
                  { label: 'Active', value: '1' },
                  { label: 'Inactive', value: '0' }
                ]}
              />
            </div>
          </FilterPopover>
          <Button onClick={openCreate} variant="primary" icon={<Plus className="w-4 h-4" />}>
            Add News / Event
          </Button>
        </div>
      </div>

      <Table
        columns={[
          {
            header: 'Image',
            key: 'image',
            render: (row) =>
              row.image ? (
                <img src={assetUrl(row.image)} alt={row.title} className="h-12 w-16 rounded-lg object-cover border border-border" />
              ) : (
                <div className="h-12 w-16 rounded-lg border border-border bg-surface-secondary flex items-center justify-center">
                  <ImageOff className="h-5 w-5 text-text-secondary/40" />
                </div>
              )
          },
          {
            header: 'Title',
            key: 'title',
            render: (row) => (
              <div className="max-w-md">
                <div className="font-semibold text-text">{row.title}</div>
                {row.description && (
                  <Tooltip content={row.description}>
                    <div className="text-xs text-text-secondary line-clamp-1">{row.description}</div>
                  </Tooltip>
                )}
              </div>
            )
          },
          {
            header: 'Category',
            key: 'category',
            render: (row) => (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                {row.category || 'News'}
              </span>
            )
          },
          {
            header: 'Date',
            key: 'date',
            render: (row) => <span className="text-xs text-text-secondary">{formatDate(row.date)}</span>
          },
          {
            header: 'Status',
            key: 'status',
            render: (row) => (
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={Number(row.status) === 1}
                  onChange={() => handleToggleStatus(row)}
                />
                <div className="w-9 h-5 bg-surface-secondary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            )
          },
          {
            header: 'Actions',
            key: 'actions',
            align: 'left',
            render: (row) => (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openEdit(row)}
                  className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all"
                  title="Edit"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(row)}
                  className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )
          }
        ]}
        data={rows}
        keyField="id"
        loading={loading}
        selectable
        selectedRows={selectedIds}
        onSelectionChange={setSelectedIds}
        onBulkDelete={handleBulkDelete}
        emptyState={{
          icon: Newspaper,
          title: 'No News & Events Found',
          description: 'Add news updates and upcoming community events.',
          actionLabel: 'Add News / Event',
          onAction: openCreate
        }}
      />

      <Modal
        isOpen={isModalOpen}
        maxWidth="max-w-3xl"
        title={selectedId ? 'Edit News / Event' : 'Add News / Event'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4 text-text">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <Input
              label="Title"
              required
              placeholder="e.g. Annual Samuh Lagan 2026"
              value={formData.title}
              onChange={(e) => {
                setFormData({ ...formData, title: e.target.value })
                if (fieldErrors.title) setFieldErrors({})
              }}
              error={fieldErrors.title}
              disabled={saving}
            />
            <Select
              label="Category"
              value={formData.category}
              onChange={(val) => setFormData({ ...formData, category: val })}
              searchable={false}
              options={[
                { label: 'News', value: 'News' },
                { label: 'Event', value: 'Event' },
                { label: 'Announcement', value: 'Announcement' }
              ]}
            />
            <DateTimePicker
              label="Date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              disabled={saving}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <Input
              label="Location (Optional)"
              placeholder="e.g. Singapuri Wadi, Surat"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              disabled={saving}
            />
            <Switch
              label="Status"
              checked={Number(formData.status ?? 1) === 1}
              onChange={(val) => setFormData({ ...formData, status: val ? 1 : 0 })}
              activeLabel="Active"
              inactiveLabel="Inactive"
              disabled={saving}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            <Input
              type="textarea"
              rows={8}
              label="Description"
              placeholder="Write article or event details..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              disabled={saving}
            />
            <div className="flex flex-col h-full">
              <label className="block text-sm font-semibold text-text-secondary mb-1.5">Image</label>
              <FileDropzone
                accept="image/*"
                className="flex-1 flex flex-col min-h-[175px]"
                onFilesSelected={(files) => setFormData({ ...formData, image: files[0] || null, remove_image: false })}
                disabled={saving}
                label="Click or Drag Image"
                previews={[
                  ...(existingImage && !formData.remove_image
                    ? [{ url: assetUrl(existingImage), onRemove: () => setFormData({ ...formData, remove_image: true }) }]
                    : []),
                  ...(formData.image instanceof File
                    ? [{ url: URL.createObjectURL(formData.image), onRemove: () => setFormData({ ...formData, image: null }) }]
                    : [])
                ]}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={saving} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
