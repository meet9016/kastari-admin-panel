'use client'

import React, { useCallback, useContext, useEffect, useState } from 'react'
import {
  BarChart2,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Users,
  AlertCircle,
  Clock,
  CalendarClock,
  X
} from 'lucide-react'
import api, { formatDate } from '../lib/api'
import { POLL_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import { AuthContext } from '../context/AuthContext'
import { hasPermission } from '../lib/permissions'
import Modal from '../components/Modal'
import Table from '../components/common/Table'
import SearchInput from '../components/common/SearchInput'
import Select from '../components/common/Select'
import Button from '../components/common/Button'
import Tooltip from '../components/common/Tooltip'
import useDebounce from '../hooks/useDebounce'

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-border bg-input-bg text-sm text-text outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/10 transition-all'
const labelCls = 'block text-xs font-semibold text-text-secondary mb-1.5'

const formatDateTime = (val) => {
  if (!val) return ''
  const d = new Date(val)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
}

const toDateTimeLocalValue = (val) => {
  if (!val) return ''
  const d = new Date(val)
  if (isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const SCHEDULE_BADGES = {
  live: {
    label: 'Live',
    cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-500'
  },
  scheduled: {
    label: 'Scheduled',
    cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
    dot: 'bg-sky-500'
  },
  ended: {
    label: 'Ended',
    cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
    dot: 'bg-rose-500'
  },
  inactive: {
    label: 'Inactive',
    cls: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
    dot: 'bg-slate-400'
  }
}

const createEmptyForm = () => ({
  question: '',
  description: '',
  start_at: '',
  end_at: '',
  status: 1,
  options: [
    { id: '', text: '' },
    { id: '', text: '' }
  ]
})

export default function PollsManager() {
  const { user } = useContext(AuthContext)
  const canAdd = hasPermission(user, 'polls.add')
  const canEdit = hasPermission(user, 'polls.edit')
  const canDelete = hasPermission(user, 'polls.delete')

  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState({ total: 0, active: 0, scheduled: 0, inactive: 0, total_votes: 0 })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [statusFilter, setStatusFilter] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [limit, setLimit] = useState(15)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [formData, setFormData] = useState(createEmptyForm)
  const [formErrors, setFormErrors] = useState({})

  const fetchPolls = useCallback(async (forceLoader = false) => {
    try {
      setLoading(true)
      const res = await api.get(POLL_ENDPOINTS.GET_LIST, {
        params: {
          search: debouncedSearch || undefined,
          status: statusFilter !== '' ? statusFilter : undefined
        },
        forceLoader,
        loaderText: forceLoader ? 'Refreshing...' : 'Loading...'
      })
      const payload = res.data?.data || {}
      setRows(Array.isArray(payload.items) ? payload.items : [])
      if (payload.summary) setSummary(payload.summary)
    } catch (_) {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter])

  useEffect(() => {
    fetchPolls()
  }, [fetchPolls])

  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearch, statusFilter])

  const totalPages = Math.max(1, Math.ceil(rows.length / limit))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedRows = rows.slice((safePage - 1) * limit, safePage * limit)

  const openCreateModal = () => {
    setEditingId('')
    setFormData(createEmptyForm())
    setFormErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setEditingId(row.id)
    setFormData({
      question: row.question || '',
      description: row.description || '',
      start_at: toDateTimeLocalValue(row.start_at),
      end_at: toDateTimeLocalValue(row.end_at),
      status: Number(row.status ?? 1),
      options: Array.isArray(row.options) && row.options.length >= 2
        ? row.options.map((o) => ({ id: o.id || '', text: o.text || '' }))
        : [{ id: '', text: '' }, { id: '', text: '' }]
    })
    setFormErrors({})
    setIsModalOpen(true)
  }

  const updateOptionText = (idx, value) => {
    setFormData((prev) => ({
      ...prev,
      options: prev.options.map((opt, i) => (i === idx ? { ...opt, text: value } : opt))
    }))
    if (formErrors.options || formErrors[`opt_${idx}`]) {
      setFormErrors((prev) => ({ ...prev, options: '', [`opt_${idx}`]: '' }))
    }
  }

  const addOptionField = () => {
    if (formData.options.length >= 10) return
    setFormData((prev) => ({
      ...prev,
      options: [...prev.options, { id: '', text: '' }]
    }))
  }

  const removeOptionField = (idx) => {
    if (formData.options.length <= 2) return
    setFormData((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== idx)
    }))
    setFormErrors((prev) => ({ ...prev, options: '' }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const errs = {}
    const q = formData.question.trim()
    if (!q) errs.question = 'Poll question is required.'
    else if (q.length < 5) errs.question = 'Question must be at least 5 characters.'

    const trimmedOpts = formData.options.map((o) => ({ id: o.id, text: String(o.text || '').trim() }))
    const seen = new Set()
    let nonEmptyCount = 0

    trimmedOpts.forEach((opt, idx) => {
      if (!opt.text) {
        if (idx < 2) errs[`opt_${idx}`] = `Option ${idx + 1} is required.`
        return
      }
      nonEmptyCount += 1
      const key = opt.text.toLowerCase()
      if (seen.has(key)) {
        errs[`opt_${idx}`] = 'Duplicate option not allowed.'
      } else {
        seen.add(key)
      }
    })

    if (nonEmptyCount < 2 && !errs.opt_0 && !errs.opt_1) {
      errs.options = 'Please provide at least 2 options.'
    }

    let startAtIso = ''
    let parsedStart = null
    if (formData.start_at) {
      parsedStart = new Date(formData.start_at)
      if (isNaN(parsedStart.getTime())) {
        errs.start_at = 'Please select a valid Start Date & Time.'
      } else {
        startAtIso = parsedStart.toISOString()
      }
    }

    let endAtIso = ''
    if (formData.end_at) {
      const parsedEnd = new Date(formData.end_at)
      if (isNaN(parsedEnd.getTime())) {
        errs.end_at = 'Please select a valid End Date & Time.'
      } else if (Number(formData.status) === 1 && parsedEnd.getTime() <= Date.now()) {
        errs.end_at = 'End Date & Time must be in the future.'
      } else if (parsedStart && !isNaN(parsedStart.getTime()) && parsedEnd.getTime() <= parsedStart.getTime()) {
        errs.end_at = 'End Date & Time must be after Start Date & Time.'
      } else {
        endAtIso = parsedEnd.toISOString()
      }
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs)
      return
    }

    const cleanOptions = trimmedOpts.filter((o) => o.text.length > 0)
    const payload = {
      question: q,
      description: formData.description.trim(),
      start_at: startAtIso,
      end_at: endAtIso,
      status: Number(formData.status) === 0 ? 0 : 1,
      options: editingId ? cleanOptions : cleanOptions.map((o) => o.text)
    }

    setSaving(true)
    setFormErrors({})
    try {
      if (editingId) {
        await api.put(POLL_ENDPOINTS.UPDATE(editingId), payload, {
          headers: { 'Content-Type': 'application/json' }
        })
        toast.success('Poll updated successfully!')
      } else {
        await api.post(POLL_ENDPOINTS.CREATE, payload, {
          headers: { 'Content-Type': 'application/json' }
        })
        const isScheduled = parsedStart && parsedStart.getTime() > Date.now()
        toast.success(
          isScheduled
            ? 'Poll scheduled! It will automatically appear to members at the Start Time.'
            : 'Poll created and live for all members!'
        )
      }
      setIsModalOpen(false)
      setEditingId('')
      setFormData(createEmptyForm())
      fetchPolls()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (row) => {
    const nextStatus = Number(row.status ?? 1) === 1 ? 0 : 1
    try {
      await api.patch(
        POLL_ENDPOINTS.STATUS(row.id),
        { status: nextStatus },
        { headers: { 'Content-Type': 'application/json' } }
      )
      toast.success(nextStatus === 1 ? 'Poll activated!' : 'Poll deactivated!')
      fetchPolls()
    } catch (_) {}
  }

  const handleDelete = async (row) => {
    if (!await confirm(`Delete poll "${row.question}"?`)) return
    try {
      await api.delete(POLL_ENDPOINTS.DELETE(row.id))
      toast.success('Poll deleted!')
      fetchPolls()
    } catch (_) {}
  }

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Community Polls</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Schedule polls with start &amp; end time. Live polls are automatically visible to all members.
          </p>
        </div>

        {canAdd && (
          <Button onClick={openCreateModal} icon={<Plus className="w-4 h-4" />} className="self-start sm:self-auto shrink-0">
            Create Poll
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setStatusFilter('')}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex items-center justify-between gap-3 ${
            statusFilter === '' ? 'bg-primary/5 border-primary/40 shadow-xs' : 'bg-surface border-border hover:border-primary/30'
          }`}
        >
          <div>
            <p className="text-xs font-semibold uppercase text-text-secondary">Total Polls</p>
            <p className="text-2xl font-bold text-text mt-1 tabular-nums">{summary.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <BarChart2 className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('live')}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex items-center justify-between gap-3 ${
            statusFilter === 'live' ? 'bg-emerald-500/10 border-emerald-500/40 shadow-xs' : 'bg-surface border-border hover:border-emerald-500/30'
          }`}
        >
          <div>
            <p className="text-xs font-semibold uppercase text-emerald-600">Live Now</p>
            <p className="text-2xl font-bold text-text mt-1 tabular-nums">{summary.active}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('scheduled')}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex items-center justify-between gap-3 ${
            statusFilter === 'scheduled' ? 'bg-sky-500/10 border-sky-500/40 shadow-xs' : 'bg-surface border-border hover:border-sky-500/30'
          }`}
        >
          <div>
            <p className="text-xs font-semibold uppercase text-sky-600">Scheduled</p>
            <p className="text-2xl font-bold text-text mt-1 tabular-nums">{summary.scheduled}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
        </button>

        <div className="rounded-2xl border border-border bg-surface p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase text-text-secondary">Total Votes</p>
            <p className="text-2xl font-bold text-text mt-1 tabular-nums">{summary.total_votes}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-surface border border-border rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          wrapperClassName="relative w-full sm:w-80"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search poll question or description..."
        />
        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            searchable={false}
            className="w-40"
            options={[
              { value: '', label: 'All Status' },
              { value: 'live', label: 'Live Now' },
              { value: 'scheduled', label: 'Scheduled' },
              { value: 'ended', label: 'Ended' },
              { value: 'inactive', label: 'Inactive' }
            ]}
          />
          <button
            type="button"
            onClick={() => fetchPolls(true)}
            disabled={loading}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-border bg-card hover:bg-surface-secondary text-text shadow-xs transition-all cursor-pointer disabled:opacity-60 shrink-0"
            title="Refresh Polls"
            aria-label="Refresh Polls"
          >
            <RefreshCw className={`w-4 h-4 text-primary ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Polls Table */}
      <Table
        columns={[
          {
            header: 'Poll Question',
            key: 'question',
            className: 'min-w-[230px] max-w-[330px]',
            render: (row) => (
              <div className="space-y-1">
                <p className="text-sm font-bold text-text leading-snug">{row.question}</p>
                {row.description ? (
                  <Tooltip content={row.description}>
                    <p className="text-xs text-text-secondary line-clamp-1">{row.description}</p>
                  </Tooltip>
                ) : null}
                <p className="text-[11px] text-text-secondary/80">
                  By {row.created_by_name || 'Admin'} • {formatDate(row.createdAt)}
                </p>
              </div>
            )
          },
          {
            header: 'Schedule',
            key: 'schedule',
            className: 'min-w-[190px] whitespace-nowrap',
            render: (row) => (
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 text-text">
                  <CalendarClock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span className="text-text-secondary font-medium">Start:</span>
                  <span className="font-semibold text-text">
                    {row.start_at ? formatDateTime(row.start_at) : 'Immediate'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-text">
                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="text-text-secondary font-medium">End:</span>
                  <span className="font-semibold text-text">
                    {row.end_at ? formatDateTime(row.end_at) : 'No end date'}
                  </span>
                </div>
              </div>
            )
          },
          {
            header: 'Options & Live Results',
            key: 'options',
            className: 'min-w-[240px] max-w-[320px]',
            render: (row) => (
              <div className="space-y-2 py-0.5">
                {(row.options || []).map((opt) => (
                  <div key={opt.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-text truncate">{opt.text}</span>
                      <span className="text-[11px] font-semibold text-text-secondary whitespace-nowrap tabular-nums">
                        {opt.percentage}% ({opt.votes_count})
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${opt.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )
          },
          {
            header: 'Votes',
            key: 'total_votes',
            align: 'center',
            className: 'whitespace-nowrap',
            render: (row) => (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold tabular-nums">
                <Users className="w-3.5 h-3.5" />
                {row.total_votes}
              </span>
            )
          },
          {
            header: 'Status',
            key: 'status',
            align: 'center',
            className: 'whitespace-nowrap',
            render: (row) => {
              const isActive = Number(row.status ?? 1) === 1
              const stateKey = row.schedule_state || (isActive ? 'live' : 'inactive')
              const meta = SCHEDULE_BADGES[stateKey] || SCHEDULE_BADGES.inactive
              return (
                <div className="flex flex-col items-center gap-1.5">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.cls}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => handleToggleStatus(row)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      canEdit ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'
                    } ${isActive ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                    title={isActive ? 'Active (click to deactivate)' : 'Inactive (click to activate)'}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                        isActive ? 'translate-x-[18px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>
              )
            }
          },
          {
            header: 'Actions',
            key: 'actions',
            align: 'center',
            className: 'whitespace-nowrap',
            render: (row) => (
              <div className="flex items-center justify-center gap-1.5">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openEditModal(row)}
                    className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                    title="Edit Poll"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(row)}
                    className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all cursor-pointer"
                    title="Delete Poll"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )
          }
        ]}
        data={paginatedRows}
        keyField="id"
        loading={loading}
        emptyState={{
          icon: BarChart2,
          title: 'No Polls Found',
          description: 'Create or schedule a community poll so members can cast their vote.',
          actionLabel: canAdd ? 'Create Poll' : undefined,
          onAction: canAdd ? openCreateModal : undefined
        }}
        pagination={{
          currentPage: safePage,
          totalPages,
          total: rows.length,
          limit,
          loading,
          onPageChange: (next) => setCurrentPage((prev) => (typeof next === 'function' ? next(prev) : next)),
          onLimitChange: (newLimit) => {
            setLimit(newLimit)
            setCurrentPage(1)
          }
        }}
      />

      {/* Create / Edit Poll Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setFormErrors({}) }}
        title={editingId ? 'Edit Poll' : 'Create Poll'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} noValidate className="space-y-4">
          <div>
            <label className={labelCls}>
              Question <span className="text-rose-500">*</span>
            </label>
            <input
              className={`${inputCls} ${formErrors.question ? 'border-rose-400 focus:border-rose-500' : ''}`}
              placeholder="e.g. When should we organize the annual gathering?"
              value={formData.question}
              onChange={(e) => {
                setFormData((p) => ({ ...p, question: e.target.value }))
                if (formErrors.question) setFormErrors((prev) => ({ ...prev, question: '' }))
              }}
            />
            {formErrors.question && (
              <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{formErrors.question}</span>
              </p>
            )}
          </div>

          <div>
            <label className={labelCls}>Description (Optional)</label>
            <textarea
              rows={2}
              className={`${inputCls} resize-none`}
              placeholder="e.g. Please cast your vote before the deadline."
              value={formData.description}
              onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="space-y-2.5 rounded-2xl border border-border bg-surface-secondary/30 p-3.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-text">
                Poll Options <span className="text-rose-500">*</span>
              </label>
              {formData.options.length < 10 && (
                <button
                  type="button"
                  onClick={addOptionField}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Option
                </button>
              )}
            </div>

            {formData.options.map((opt, idx) => (
              <div key={idx}>
                <div className="flex items-center gap-2">
                  <input
                    className={`${inputCls} bg-card ${formErrors[`opt_${idx}`] ? 'border-rose-400 focus:border-rose-500' : ''}`}
                    placeholder={
                      idx === 0
                        ? 'e.g. Sunday Morning'
                        : idx === 1
                        ? 'e.g. Saturday Evening'
                        : `Option ${idx + 1}`
                    }
                    value={opt.text}
                    onChange={(e) => updateOptionText(idx, e.target.value)}
                  />
                  {formData.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOptionField(idx)}
                      className="p-2 rounded-xl border border-border bg-card text-text-secondary hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                      title="Remove option"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {formErrors[`opt_${idx}`] && (
                  <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formErrors[`opt_${idx}`]}</span>
                  </p>
                )}
              </div>
            ))}

            {formErrors.options && (
              <p className="text-xs text-rose-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{formErrors.options}</span>
              </p>
            )}
          </div>

          {/* Start & End Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-2xl border border-border bg-surface-secondary/30 p-3.5">
            <div>
              <label className={labelCls}>Start Date &amp; Time (Optional)</label>
              <input
                type="datetime-local"
                className={`${inputCls} bg-card ${formErrors.start_at ? 'border-rose-400 focus:border-rose-500' : ''}`}
                value={formData.start_at}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, start_at: e.target.value }))
                  if (formErrors.start_at || formErrors.end_at) {
                    setFormErrors((prev) => ({ ...prev, start_at: '', end_at: '' }))
                  }
                }}
              />
              {formErrors.start_at ? (
                <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formErrors.start_at}</span>
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-text-secondary">
                  Leave empty to show immediately.
                </p>
              )}
            </div>

            <div>
              <label className={labelCls}>End Date &amp; Time (Optional)</label>
              <input
                type="datetime-local"
                min={formData.start_at || toDateTimeLocalValue(new Date())}
                className={`${inputCls} bg-card ${formErrors.end_at ? 'border-rose-400 focus:border-rose-500' : ''}`}
                value={formData.end_at}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, end_at: e.target.value }))
                  if (formErrors.end_at) setFormErrors((prev) => ({ ...prev, end_at: '' }))
                }}
              />
              {formErrors.end_at ? (
                <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formErrors.end_at}</span>
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-text-secondary">
                  Auto-closes voting after this time.
                </p>
              )}
            </div>
          </div>

          <Select
            label="Visibility Status"
            searchable={false}
            value={String(formData.status)}
            onChange={(v) => setFormData((p) => ({ ...p, status: Number(v) }))}
            options={[
              { value: '1', label: 'Active (Auto-shows between Start & End time)' },
              { value: '0', label: 'Inactive (Hidden from members)' }
            ]}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => { setIsModalOpen(false); setFormErrors({}) }}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving} disabled={saving}>
              {editingId ? 'Save Changes' : 'Launch Poll'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
