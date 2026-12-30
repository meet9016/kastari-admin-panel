'use client'

import React, { useCallback, useContext, useEffect, useState } from 'react'
import { Bell, Send, Trash2, Clock, FileText, Users } from 'lucide-react'
import api, { formatDate } from '../lib/api'
import { NOTIFICATION_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import { AuthContext } from '../context/AuthContext'
import { hasPermission } from '../lib/permissions'
import Modal from '../components/Modal'
import Table from '../components/common/Table'
import SearchInput from '../components/common/SearchInput'
import Select from '../components/common/Select'
import Button from '../components/common/Button'
import Input from '../components/common/Input'
import useDebounce from '../hooks/useDebounce'

const STATUS_BADGES = {
  sent: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  scheduled: 'bg-sky-500/10 text-sky-600 border-sky-500/20',
  draft: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
  failed: 'bg-rose-500/10 text-rose-600 border-rose-500/20'
}

const AUDIENCE_LABELS = {
  all_members: 'All Active Members',
  approved_members: 'Approved Members',
  committee_members: 'Committee Members',
  specific_member: 'Specific Member'
}

const emptyForm = {
  title: '',
  message: '',
  category: 'Announcement',
  audience: 'all_members',
  channel: 'in_app',
  delivery_status: 'sent',
  scheduled_at: ''
}

export default function NotificationsManager() {
  const { user } = useContext(AuthContext)
  const canAdd = hasPermission(user, 'notifications.add')
  const canDelete = hasPermission(user, 'notifications.delete')

  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState({ total: 0, sent: 0, draft: 0, scheduled: 0 })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [categoryFilter, setCategoryFilter] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState(emptyForm)

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(NOTIFICATION_ENDPOINTS.GET_LIST, {
        params: {
          search: debouncedSearch || undefined,
          category: categoryFilter || undefined,
          limit: 100
        }
      })
      const payload = res.data?.data || {}
      setRows(Array.isArray(payload.items) ? payload.items : [])
      if (payload.summary) setSummary(payload.summary)
    } catch (_) {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, categoryFilter])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.message.trim()) {
      toast.error('Title and message are required')
      return
    }
    setSaving(true)
    try {
      const res = await api.post(NOTIFICATION_ENDPOINTS.SEND, formData, { headers: { 'Content-Type': 'application/json' } })
      toast.success(res.data?.message || 'Notification created')
      setIsModalOpen(false)
      setFormData(emptyForm)
      fetchNotifications()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (row) => {
    if (!await confirm(`Delete notification "${row.title}"?`)) return
    try {
      await api.delete(NOTIFICATION_ENDPOINTS.DELETE(row.id))
      toast.success('Notification deleted')
      fetchNotifications()
    } catch (_) {}
  }

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Notifications &amp; Broadcasts</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Send announcements, event reminders, and alerts to community members or committee teams.
          </p>
        </div>
        {canAdd && (
          <Button onClick={() => { setFormData(emptyForm); setIsModalOpen(true) }} icon={<Send className="w-4 h-4" />}>
            New Notification
          </Button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase text-text-secondary flex items-center gap-1.5"><Bell className="w-3.5 h-3.5" /> Total</p>
          <p className="text-2xl font-bold text-text mt-1">{summary.total}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase text-emerald-600 flex items-center gap-1.5"><Send className="w-3.5 h-3.5" /> Sent</p>
          <p className="text-2xl font-bold text-text mt-1">{summary.sent}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase text-sky-600 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Scheduled</p>
          <p className="text-2xl font-bold text-text mt-1">{summary.scheduled}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Drafts</p>
          <p className="text-2xl font-bold text-text mt-1">{summary.draft}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, message, sender..." />
        <Select
          value={categoryFilter}
          onChange={setCategoryFilter}
          searchable={false}
          className="w-44"
          options={[
            { value: '', label: 'All Categories' },
            ...['General', 'Announcement', 'Event', 'Approval', 'Reminder', 'Alert', 'Emergency'].map((c) => ({ value: c, label: c }))
          ]}
        />
      </div>

      <Table
        columns={[
          {
            header: 'Notification',
            key: 'title',
            render: (row) => (
              <div className="max-w-md">
                <p className="font-semibold text-text">{row.title}</p>
                <p className="text-xs text-text-secondary line-clamp-2 mt-0.5">{row.message}</p>
              </div>
            )
          },
          {
            header: 'Category & Channel',
            key: 'category',
            render: (row) => (
              <div className="text-xs">
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">{row.category}</span>
                <p className="text-text-secondary mt-1 uppercase text-[10px] font-bold">{row.channel.replace('_', ' ')}</p>
              </div>
            )
          },
          {
            header: 'Audience',
            key: 'audience',
            render: (row) => (
              <div className="text-xs">
                <p className="font-medium text-text flex items-center gap-1"><Users className="w-3.5 h-3.5 text-primary" /> {AUDIENCE_LABELS[row.audience] || row.audience}</p>
                <p className="text-text-secondary">{row.recipient_count} recipient(s)</p>
              </div>
            )
          },
          {
            header: 'Status & Date',
            key: 'delivery_status',
            render: (row) => (
              <div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${STATUS_BADGES[row.delivery_status] || STATUS_BADGES.sent}`}>
                  {row.delivery_status}
                </span>
                <p className="text-[11px] text-text-secondary mt-1">{formatDate(row.sent_at || row.scheduled_at || row.createdAt)}</p>
              </div>
            )
          },
          {
            header: 'Actions',
            key: 'actions',
            render: (row) => (
              <div className="flex items-center gap-2">
                {canDelete && (
                  <button type="button" onClick={() => handleDelete(row)} className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl cursor-pointer" title="Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )
          }
        ]}
        data={rows}
        keyField="id"
        loading={loading}
        emptyState={{
          icon: Bell,
          title: 'No Notifications Yet',
          description: 'Compose and broadcast important announcements to your community.',
          actionLabel: canAdd ? 'New Notification' : undefined,
          onAction: canAdd ? () => { setFormData(emptyForm); setIsModalOpen(true) } : undefined
        }}
      />

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Compose Notification" maxWidth="max-w-2xl">
        <form onSubmit={handleSend} className="space-y-4">
          <Input label="Title" required placeholder="e.g. Annual General Meeting Notice" value={formData.title} onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Category" searchable={false} value={formData.category} onChange={(v) => setFormData((p) => ({ ...p, category: v }))} options={['General', 'Announcement', 'Event', 'Approval', 'Reminder', 'Alert', 'Emergency'].map((c) => ({ value: c, label: c }))} />
            <Select label="Audience" searchable={false} value={formData.audience} onChange={(v) => setFormData((p) => ({ ...p, audience: v }))} options={[{ value: 'all_members', label: 'All Active Members' }, { value: 'approved_members', label: 'Approved Members' }, { value: 'committee_members', label: 'Committee Members' }]} />
            <Select label="Channel" searchable={false} value={formData.channel} onChange={(v) => setFormData((p) => ({ ...p, channel: v }))} options={[{ value: 'in_app', label: 'In-App' }, { value: 'push', label: 'Push Notification' }, { value: 'sms', label: 'SMS' }, { value: 'email', label: 'Email' }, { value: 'all', label: 'All Channels' }]} />
          </div>
          <Input type="textarea" rows={4} label="Message" required placeholder="Write the notification message..." value={formData.message} onChange={(e) => setFormData((p) => ({ ...p, message: e.target.value }))} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Action" searchable={false} value={formData.delivery_status} onChange={(v) => setFormData((p) => ({ ...p, delivery_status: v }))} options={[{ value: 'sent', label: 'Send Immediately' }, { value: 'scheduled', label: 'Schedule for Later' }, { value: 'draft', label: 'Save as Draft' }]} />
            {formData.delivery_status === 'scheduled' && (
              <Input label="Schedule Date & Time" type="datetime-local" value={formData.scheduled_at} onChange={(e) => setFormData((p) => ({ ...p, scheduled_at: e.target.value }))} />
            )}
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving} icon={<Send className="w-4 h-4" />}>
              {formData.delivery_status === 'sent' ? 'Send Notification' : formData.delivery_status === 'scheduled' ? 'Schedule' : 'Save Draft'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
