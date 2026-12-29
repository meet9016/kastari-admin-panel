'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Sparkles, Plus, Edit2, Trash2, ImageOff } from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import { ACTIVITY_ENDPOINTS } from '../utils/endpoints'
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
import FileDropzone from '../components/common/FileDropzone'
import useDebounce from '../hooks/useDebounce'

const emptyForm = {
  title: '',
  subtitle: '',
  description: '',
  link: '',
  order: 0,
  status: 1,
  image: null,
  remove_image: false
}

export default function Activities() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [filters, setFilters] = useState({ status: '' })
  const [draftFilters, setDraftFilters] = useState({ status: '' })
  const [showFilters, setShowFilters] = useState(false)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [existingImage, setExistingImage] = useState('')
  const [formData, setFormData] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})

  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(ACTIVITY_ENDPOINTS.GET_LIST, {
        params: { search: debouncedSearch, status: filters.status, limit: 100 }
      })
      setRows(Array.isArray(res.data?.data) ? res.data.data : [])
    } catch (_) {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, filters.status])

  useEffect(() => {
    fetchActivities()
  }, [fetchActivities])

  const openCreate = () => {
    setSelectedId('')
    setExistingImage('')
    setFormData({ ...emptyForm, order: rows.length + 1 })
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const openEdit = (row) => {
    setSelectedId(row.id || row._id)
    setExistingImage(row.image || '')
    setFormData({
      title: row.title || '',
      subtitle: row.subtitle || '',
      description: row.description || '',
      link: row.link || '',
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
    if (!await confirm(`Delete activity "${row.title}"?`)) return
    try {
      await api.delete(ACTIVITY_ENDPOINTS.DELETE(id))
      toast.success('Activity deleted')
      fetchActivities()
    } catch (_) {}
  }

  const handleToggleStatus = async (row) => {
    const id = row.id || row._id
    const newStatus = Number(row.status) === 1 ? 0 : 1
    setRows((prev) => prev.map((r) => ((r.id || r._id) === id ? { ...r, status: newStatus } : r)))
    try {
      await api.put(ACTIVITY_ENDPOINTS.UPDATE(id), { status: newStatus }, { headers: { 'Content-Type': 'application/json' } })
      toast.success('Status updated')
    } catch (_) {
      fetchActivities()
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      setFieldErrors({ title: 'Activity title is required' })
      return
    }

    setSaving(true)
    setFieldErrors({})
    try {
      const payload = new FormData()
      payload.append('title', formData.title.trim())
      payload.append('subtitle', formData.subtitle.trim())
      payload.append('description', formData.description.trim())
      payload.append('link', formData.link.trim())
      payload.append('order', String(Number(formData.order || 0)))
      payload.append('status', String(Number(formData.status ?? 1)))
      if (formData.image instanceof File) {
        payload.append('image', formData.image)
      }
      if (formData.remove_image) {
        payload.append('remove_image', 'true')
      }

      if (selectedId) {
        await api.put(ACTIVITY_ENDPOINTS.UPDATE(selectedId), payload)
      } else {
        await api.post(ACTIVITY_ENDPOINTS.CREATE, payload)
      }

      toast.success('Activity saved successfully')
      setIsModalOpen(false)
      fetchActivities()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 animate-slide-up text-text">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Kshatriya Samaj Activities</h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Manage community activities (e.g. Sneh Samelan, General Check Up, Tejashwi Tarlao, Samuh Lagna).
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SearchInput
            placeholder="Search activities..."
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
            activeCount={filters.status ? 1 : 0}
            onClear={() => {
              setDraftFilters({ status: '' })
              setFilters({ status: '' })
              setShowFilters(false)
            }}
            onApply={() => {
              setFilters(draftFilters)
              setShowFilters(false)
            }}
          >
            <Select
              label="Status"
              value={draftFilters.status}
              onChange={(val) => setDraftFilters({ status: val })}
              searchable={false}
              options={[
                { label: 'All Status', value: '' },
                { label: 'Active', value: '1' },
                { label: 'Inactive', value: '0' }
              ]}
            />
          </FilterPopover>
          <Button onClick={openCreate} variant="primary" icon={<Plus className="w-4 h-4" />}>
            Add Activity
          </Button>
        </div>
      </div>

      <Table
        columns={[
          {
            header: 'Order',
            key: 'order',
            render: (row) => (
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-surface-secondary font-bold text-xs text-text">
                {row.order ?? 0}
              </span>
            )
          },
          {
            header: 'Image',
            key: 'image',
            render: (row) =>
              row.image ? (
                <img src={assetUrl(row.image)} alt={row.title} className="h-12 w-12 rounded-full object-cover border border-border" />
              ) : (
                <div className="h-12 w-12 rounded-full border border-border bg-surface-secondary flex items-center justify-center">
                  <ImageOff className="h-4 w-4 text-text-secondary/40" />
                </div>
              )
          },
          {
            header: 'Title',
            key: 'title',
            render: (row) => (
              <div className="max-w-md">
                <div className="font-semibold text-text">{row.title}</div>
                {row.description && <div className="text-xs text-text-secondary line-clamp-1">{row.description}</div>}
              </div>
            )
          },
          {
            header: 'Link',
            key: 'link',
            render: (row) => <span className="text-xs font-mono text-text-secondary">{row.link || '-'}</span>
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
        emptyState={{
          icon: Sparkles,
          title: 'No Activities Found',
          description: 'Add Kshatriya Samaj activities such as Sneh Samelan, General Check Up, Tejashwi Tarlao, Samuh Lagna.',
          actionLabel: 'Add Activity',
          onAction: openCreate
        }}
      />

      <Modal
        isOpen={isModalOpen}
        maxWidth="max-w-2xl"
        title={selectedId ? 'Edit Activity' : 'Add Activity'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4 text-text">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Activity Title"
              required
              placeholder="e.g. Sneh Samelan"
              value={formData.title}
              onChange={(e) => {
                setFormData({ ...formData, title: e.target.value })
                if (fieldErrors.title) setFieldErrors({})
              }}
              error={fieldErrors.title}
              disabled={saving}
            />
            <Input
              label="Subtitle (Optional)"
              placeholder="Short tagline"
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              disabled={saving}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <Input
              label="Link URL (Optional)"
              placeholder="e.g. # or /activities/samuh-lagna"
              value={formData.link}
              onChange={(e) => setFormData({ ...formData, link: e.target.value })}
              disabled={saving}
            />
            <Input
              label="Display Order"
              type="number"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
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
              rows={7}
              label="Description (Optional)"
              placeholder="Details about this activity..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              disabled={saving}
            />
            <div className="flex flex-col h-full">
              <label className="block text-sm font-semibold text-text-secondary mb-1.5">Activity Image</label>
              <FileDropzone
                accept="image/*"
                className="flex-1 flex flex-col min-h-[175px]"
                onFilesSelected={(files) => setFormData({ ...formData, image: files[0] || null, remove_image: false })}
                disabled={saving}
                label="Click or Drag Activity Image"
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
              {saving ? 'Saving...' : 'Save Activity'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
