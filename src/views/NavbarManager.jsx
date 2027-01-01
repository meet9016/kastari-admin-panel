'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Menu, Plus, Edit2, Trash2, ExternalLink, ListTree, Settings } from 'lucide-react'
import { useRouter } from 'next/navigation'
import api from '../lib/api'
import { NAVBAR_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import Modal from '../components/Modal'
import Input from '../components/common/Input'
import Button from '../components/common/Button'
import Switch from '../components/common/Switch'
import Table from '../components/common/Table'
import SearchInput from '../components/common/SearchInput'
import useDebounce from '../hooks/useDebounce'

const emptyForm = {
  label: '',
  link: '#',
  order: 0,
  open_in_new_tab: false,
  status: 1,
  sub_items: []
}

export default function NavbarManager() {
  const router = useRouter()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [formData, setFormData] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})

  const fetchNavbar = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(NAVBAR_ENDPOINTS.GET_LIST, {
        params: { search: debouncedSearch, limit: 100 }
      })
      setRows(Array.isArray(res.data?.data) ? res.data.data : [])
    } catch (_) {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch])

  useEffect(() => {
    fetchNavbar()
  }, [fetchNavbar])

  const openCreate = () => {
    setSelectedId('')
    setFormData({
      ...emptyForm,
      order: rows.length + 1
    })
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const openEdit = (row) => {
    setSelectedId(row.id || row._id)
    setFormData({
      label: row.label || '',
      link: row.link || '#',
      order: Number(row.order ?? 0),
      open_in_new_tab: Boolean(row.open_in_new_tab),
      status: Number(row.status ?? 1),
      sub_items: Array.isArray(row.sub_items)
        ? row.sub_items.map((sub, i) => ({
            label: sub.label || '',
            link: sub.link || '#',
            order: Number(sub.order ?? i + 1),
            open_in_new_tab: Boolean(sub.open_in_new_tab),
            status: Number(sub.status ?? 1)
          }))
        : []
    })
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const handleDelete = async (row) => {
    const id = row.id || row._id
    if (!id) return
    if (!await confirm(`Delete menu item "${row.label}"?`)) return
    try {
      await api.delete(NAVBAR_ENDPOINTS.DELETE(id))
      toast.success('Menu item deleted')
      fetchNavbar()
    } catch (_) {}
  }

  const handleToggleStatus = async (row) => {
    const id = row.id || row._id
    const newStatus = Number(row.status) === 1 ? 0 : 1
    setRows((prev) => prev.map((r) => ((r.id || r._id) === id ? { ...r, status: newStatus } : r)))
    try {
      await api.put(NAVBAR_ENDPOINTS.UPDATE(id), { status: newStatus }, { headers: { 'Content-Type': 'application/json' } })
      toast.success('Status updated')
    } catch (_) {
      fetchNavbar()
    }
  }

  const addSubItem = () => {
    setFormData((prev) => ({
      ...prev,
      sub_items: [
        ...prev.sub_items,
        { label: '', link: '#', order: prev.sub_items.length + 1, open_in_new_tab: false, status: 1 }
      ]
    }))
  }

  const updateSubItem = (index, field, value) => {
    setFormData((prev) => {
      const next = [...prev.sub_items]
      next[index] = { ...next[index], [field]: value }
      return { ...prev, sub_items: next }
    })
  }

  const removeSubItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      sub_items: prev.sub_items.filter((_, i) => i !== index)
    }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!formData.label.trim()) {
      setFieldErrors({ label: 'Menu label is required' })
      return
    }
    setSaving(true)
    setFieldErrors({})
    try {
      const payload = {
        label: formData.label.trim(),
        link: formData.link.trim() || '#',
        order: Number(formData.order || 0),
        open_in_new_tab: Boolean(formData.open_in_new_tab),
        status: Number(formData.status ?? 1),
        sub_items: formData.sub_items
          .filter((s) => s.label.trim())
          .map((s, idx) => ({
            label: s.label.trim(),
            link: s.link.trim() || '#',
            order: Number(s.order ?? idx + 1),
            open_in_new_tab: Boolean(s.open_in_new_tab),
            status: Number(s.status ?? 1)
          }))
      }

      if (selectedId) {
        await api.put(NAVBAR_ENDPOINTS.UPDATE(selectedId), payload, {
          headers: { 'Content-Type': 'application/json' }
        })
      } else {
        await api.post(NAVBAR_ENDPOINTS.CREATE, payload, {
          headers: { 'Content-Type': 'application/json' }
        })
      }

      toast.success('Navbar item saved successfully')
      setIsModalOpen(false)
      fetchNavbar()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 animate-slide-up text-text">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Navbar Menu</h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Manage top navigation links and dropdown sub-menus. Edit logo, topbar address/timing, and &quot;Book a Wadi&quot; button in Site Settings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            placeholder="Search menu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
          />
          <Button
            type="button"
            variant="outline"
            icon={<Settings className="w-4 h-4" />}
            onClick={() => router.push('/admin/settings')}
          >
            Topbar &amp; CTA
          </Button>
          <Button
            onClick={openCreate}
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
          >
            Add Menu Item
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
            header: 'Label',
            key: 'label',
            render: (row) => (
              <div className="font-semibold text-text flex items-center gap-2">
                <span>{row.label}</span>
                {row.open_in_new_tab && <ExternalLink className="w-3.5 h-3.5 text-text-secondary" />}
              </div>
            )
          },
          {
            header: 'Link / URL',
            key: 'link',
            render: (row) => <span className="text-xs font-mono text-text-secondary">{row.link || '#'}</span>
          },
          {
            header: 'Dropdown Sub-Items',
            key: 'sub_items',
            render: (row) =>
              Array.isArray(row.sub_items) && row.sub_items.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {row.sub_items.map((sub, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-medium">
                      <ListTree className="w-3 h-3" />
                      {sub.label}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-text-secondary">-</span>
              )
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
          icon: Menu,
          title: 'No Navbar Items Found',
          description: 'Add navigation links like Home, About, Management, Activities, Media, Contact.',
          actionLabel: 'Add Menu Item',
          onAction: openCreate
        }}
      />

      <Modal
        isOpen={isModalOpen}
        maxWidth="max-w-3xl"
        title={selectedId ? 'Edit Navbar Item' : 'Add Navbar Item'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4 text-text">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Menu Label"
              required
              placeholder="e.g. Activities"
              value={formData.label}
              onChange={(e) => {
                setFormData({ ...formData, label: e.target.value })
                if (fieldErrors.label) setFieldErrors({})
              }}
              error={fieldErrors.label}
              disabled={saving}
            />
            <Input
              label="Link / URL"
              placeholder="e.g. /about or #"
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
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <Switch
              label="Status"
              checked={Number(formData.status ?? 1) === 1}
              onChange={(val) => setFormData({ ...formData, status: val ? 1 : 0 })}
              activeLabel="Active"
              inactiveLabel="Inactive"
              disabled={saving}
            />
            <Switch
              label="Open in New Tab"
              checked={Boolean(formData.open_in_new_tab)}
              onChange={(val) => setFormData({ ...formData, open_in_new_tab: val })}
              activeLabel="Yes"
              inactiveLabel="No"
              disabled={saving}
            />
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-text">Dropdown Sub-Items (Optional)</h4>
                <p className="text-xs text-text-secondary">Add sub-links that appear when hovering/clicking this menu item.</p>
              </div>
              <Button type="button" variant="outline" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={addSubItem}>
                Add Sub-Item
              </Button>
            </div>

            {formData.sub_items.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-text-secondary">
                No dropdown sub-items added.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {formData.sub_items.map((sub, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-surface-secondary/50 border border-border">
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        placeholder="Sub-menu label"
                        value={sub.label}
                        onChange={(e) => updateSubItem(idx, 'label', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-input-bg border border-border text-text outline-none focus:border-primary"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        placeholder="Link (e.g. /samuh-lagan or #)"
                        value={sub.link}
                        onChange={(e) => updateSubItem(idx, 'link', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-input-bg border border-border text-text outline-none focus:border-primary"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        placeholder="Order"
                        value={sub.order}
                        onChange={(e) => updateSubItem(idx, 'order', Number(e.target.value))}
                        className="w-full px-2.5 py-2 text-xs rounded-lg bg-input-bg border border-border text-text outline-none focus:border-primary"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeSubItem(idx)}
                        className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                        title="Remove sub-item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={saving} disabled={saving}>
              {saving ? 'Saving...' : 'Save Menu Item'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
