'use client'

import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Eye,
  MapPin,
  Users,
  Phone,
  Mail,
  Loader2,
  RefreshCw
} from 'lucide-react'
import api, { formatDate } from '../lib/api'
import { BOOKING_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import { AuthContext } from '../context/AuthContext'
import { hasPermission } from '../lib/permissions'
import Modal from '../components/Modal'
import Table from '../components/common/Table'
import SearchInput from '../components/common/SearchInput'
import FilterPopover from '../components/common/FilterPopover'
import Select from '../components/common/Select'
import Button from '../components/common/Button'
import Tooltip from '../components/common/Tooltip'
import useDebounce from '../hooks/useDebounce'

const STATUS_BADGES = {
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  rejected: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  cancelled: 'bg-slate-500/10 text-slate-500 border-slate-500/20'
}

const SLOT_BADGES = {
  'Full Day': {
    label: 'Full Day',
    cls: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25'
  },
  Morning: {
    label: 'Half Day (Morning)',
    cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
  },
  Evening: {
    label: 'Evening',
    cls: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25'
  }
}

const formatBookingDate = (val) => {
  if (!val) return '-'
  const match = String(val).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (match) return `${match[3]}/${match[2]}/${match[1]}`
  return formatDate(val)
}

const formatDateTime = (val) => {
  if (!val) return '-'
  const d = new Date(val)
  if (isNaN(d.getTime())) return '-'
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
}

const BATCH_WINDOW_MS = 2 * 60 * 1000 // 2 minutes window to group multi-day submissions

const parseBookingCodeNum = (code = '') => {
  const m = String(code).match(/(\d+)/)
  return m ? Number(m[1]) : 0
}

const groupBookingRows = (rawItems = []) => {
  const sorted = [...rawItems].sort((a, b) => {
    const ta = new Date(a.createdAt || 0).getTime()
    const tb = new Date(b.createdAt || 0).getTime()
    return tb - ta
  })

  const groups = []

  sorted.forEach((item) => {
    const sig = [
      item.user_id || item.user_name || '',
      item.place_id || item.place_name || '',
      item.event_type || '',
      String(item.notes || '').trim()
    ].join('|')
    const itemTime = new Date(item.createdAt || 0).getTime()

    const match = groups.find((g) => {
      if (g._sig !== sig) return false
      if (!Number.isFinite(itemTime) || !Number.isFinite(g._lastTime)) return false
      if (Math.abs(g._lastTime - itemTime) > BATCH_WINDOW_MS) return false
      // Avoid merging two bookings for the exact same date
      if (g.items.some((x) => x.booking_date === item.booking_date)) return false
      return true
    })

    if (match) {
      match.items.push(item)
      if (itemTime > match._lastTime) match._lastTime = itemTime
      if (itemTime < match._firstTime) match._firstTime = itemTime
    } else {
      groups.push({
        _sig: sig,
        _firstTime: itemTime,
        _lastTime: itemTime,
        items: [item]
      })
    }
  })

  return groups.map((g) => {
    const items = [...g.items].sort((a, b) => String(a.booking_date).localeCompare(String(b.booking_date)))
    const codes = [...items]
      .map((x) => x.booking_code)
      .filter(Boolean)
      .sort((a, b) => parseBookingCodeNum(a) - parseBookingCodeNum(b))
    const codeLabel =
      codes.length > 1 ? `${codes[0]} – ${codes[codes.length - 1]}` : codes[0] || '-'

    const statuses = Array.from(new Set(items.map((x) => x.status || 'pending')))
    const overallStatus = statuses.length === 1 ? statuses[0] : 'partial'
    const pendingItems = items.filter((x) => x.status === 'pending')
    const approvedItems = items.filter((x) => x.status === 'approved')
    const rejectedItems = items.filter((x) => x.status === 'rejected')
    const cancelledItems = items.filter((x) => x.status === 'cancelled')
    const adminRemarksList = Array.from(
      new Set(items.map((x) => String(x.admin_remarks || '').trim()).filter(Boolean))
    )

    const primary = items[0]
    return {
      ...primary,
      groupKey: items.map((x) => x.id).join('_'),
      items,
      isGroup: items.length > 1,
      dayCount: items.length,
      codeLabel,
      overallStatus,
      pendingCount: pendingItems.length,
      approvedCount: approvedItems.length,
      rejectedCount: rejectedItems.length,
      cancelledCount: cancelledItems.length,
      admin_remarks: adminRemarksList.join(' | '),
      createdAt: new Date(g._lastTime || primary.createdAt).toISOString()
    }
  })
}

const getStatusPillClass = (status) => {
  if (status === 'partial') {
    return 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25'
  }
  return STATUS_BADGES[status] || STATUS_BADGES.pending
}

const getStatusDotClass = (status) => {
  if (status === 'approved') return 'bg-emerald-500'
  if (status === 'rejected') return 'bg-rose-500'
  if (status === 'cancelled') return 'bg-slate-400'
  return 'bg-amber-500'
}

export default function WadiBookings() {
  const { user } = useContext(AuthContext)
  const canEdit = hasPermission(user, 'bookings.edit')
  const canDelete = hasPermission(user, 'bookings.delete')

  const [rows, setRows] = useState([])
  const [places, setPlaces] = useState([])
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0
  })
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [currentPage, setCurrentPage] = useState(1)
  const [limit, setLimit] = useState(15)

  const [filters, setFilters] = useState({ status: '', place_id: '' })
  const [draftFilters, setDraftFilters] = useState({ status: '', place_id: '' })
  const [showFilters, setShowFilters] = useState(false)

  const [reviewModal, setReviewModal] = useState({
    isOpen: false,
    booking: null,
    action: 'view', // 'view' | 'approved' | 'rejected'
    remarks: ''
  })
  const [updating, setUpdating] = useState(false)

  const fetchPlaces = useCallback(async () => {
    try {
      const res = await api.get(BOOKING_ENDPOINTS.GET_PLACES, { silent: true })
      setPlaces(Array.isArray(res.data?.data) ? res.data.data : [])
    } catch (_) {}
  }, [])

  const fetchBookings = useCallback(async (forceLoader = false) => {
    try {
      setLoading(true)
      const res = await api.get(BOOKING_ENDPOINTS.ADMIN_LIST, {
        params: {
          search: debouncedSearch || undefined,
          status: filters.status || undefined,
          place_id: filters.place_id || undefined
        },
        forceLoader,
        loaderText: forceLoader ? 'Refreshing...' : 'Loading...'
      })
      const payload = res.data?.data || {}
      setRows(Array.isArray(payload.items) ? payload.items : [])
      if (payload.summary) {
        setSummary(payload.summary)
      }
    } catch (_) {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, filters.status, filters.place_id])

  useEffect(() => {
    fetchPlaces()
  }, [fetchPlaces])

  useEffect(() => {
    fetchBookings()
  }, [fetchBookings])

  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearch, filters.status, filters.place_id])

  const groupedRows = useMemo(() => groupBookingRows(rows), [rows])

  const totalPages = Math.max(1, Math.ceil(groupedRows.length / limit))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedRows = groupedRows.slice((safePage - 1) * limit, safePage * limit)

  const openReviewModal = (group, action = 'view') => {
    setReviewModal({
      isOpen: true,
      booking: group,
      action,
      remarks: group.admin_remarks || ''
    })
  }

  const updateItemsStatus = async (targetItems, targetStatus) => {
    const validTargets = (targetItems || []).filter(
      (item) => item.status !== 'cancelled' && item.status !== targetStatus
    )
    if (validTargets.length === 0) return

    setUpdating(true)
    try {
      const remarks = reviewModal.remarks.trim()
      const failed = []
      let successCount = 0

      for (const item of validTargets) {
        try {
          await api.patch(
            BOOKING_ENDPOINTS.ADMIN_STATUS(item.id),
            { status: targetStatus, admin_remarks: remarks },
            {
              headers: { 'Content-Type': 'application/json' },
              skipErrorToast: validTargets.length > 1
            }
          )
          successCount += 1
        } catch (err) {
          failed.push(`${formatBookingDate(item.booking_date)}: ${err.response?.data?.message || 'Failed'}`)
        }
      }

      if (failed.length > 0) {
        toast.warning(
          `Updated ${successCount}/${validTargets.length} slot(s). Failed: ${failed.join(', ')}`
        )
      } else if (validTargets.length > 1) {
        toast.success(
          targetStatus === 'approved'
            ? `All ${successCount} dates approved & slots locked!`
            : `All ${successCount} dates rejected.`
        )
      } else {
        toast.success(
          targetStatus === 'approved' ? 'Booking approved & slot locked!' : 'Booking rejected'
        )
      }

      setReviewModal({ isOpen: false, booking: null, action: 'view', remarks: '' })
      fetchBookings()
    } finally {
      setUpdating(false)
    }
  }

  const handleStatusSubmit = async (targetStatus) => {
    const group = reviewModal.booking
    if (!group) return
    const allItems = Array.isArray(group.items) ? group.items : [group]
    const pendingItems = allItems.filter((x) => x.status === 'pending')
    const targets = pendingItems.length > 0 ? pendingItems : allItems
    await updateItemsStatus(targets, targetStatus)
  }

  const handleSingleItemStatus = async (item, targetStatus) => {
    await updateItemsStatus([item], targetStatus)
  }

  const handleDelete = async (row) => {
    const itemsToDelete = Array.isArray(row.items) && row.items.length > 0 ? row.items : [row]
    const confirmMsg =
      itemsToDelete.length > 1
        ? `Delete all ${itemsToDelete.length} bookings (${row.codeLabel}) for ${row.user_name}?`
        : `Delete booking ${row.booking_code} (${row.user_name})?`
    if (!await confirm(confirmMsg)) return

    try {
      for (const item of itemsToDelete) {
        await api.delete(BOOKING_ENDPOINTS.ADMIN_DELETE(item.id))
      }
      toast.success(
        itemsToDelete.length > 1
          ? `${itemsToDelete.length} bookings deleted`
          : 'Booking deleted'
      )
      fetchBookings()
    } catch (_) {}
  }

  const activeFilterCount = [filters.status, filters.place_id].filter(Boolean).length

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-6">
      {/* Header with Search + Filter + Refresh */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Wadi Bookings</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Review member booking requests and approve or reject date slots.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            wrapperClassName="relative w-full sm:w-72"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking ID, name, phone..."
          />

          <FilterPopover
            isOpen={showFilters}
            onToggle={() => {
              setDraftFilters(filters)
              setShowFilters((prev) => !prev)
            }}
            onClose={() => setShowFilters(false)}
            activeCount={activeFilterCount}
            onClear={() => {
              const cleared = { status: '', place_id: '' }
              setDraftFilters(cleared)
              setFilters(cleared)
              setShowFilters(false)
            }}
            onApply={() => {
              setFilters(draftFilters)
              setShowFilters(false)
            }}
          >
            <div className="space-y-3 p-1">
              <Select
                label="Status"
                value={draftFilters.status}
                onChange={(val) => setDraftFilters((prev) => ({ ...prev, status: val }))}
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'pending', label: 'Pending' },
                  { value: 'approved', label: 'Approved' },
                  { value: 'rejected', label: 'Rejected' },
                  { value: 'cancelled', label: 'Cancelled' }
                ]}
              />
              <Select
                label="Wadi / Place"
                value={draftFilters.place_id}
                onChange={(val) => setDraftFilters((prev) => ({ ...prev, place_id: val }))}
                options={[
                  { value: '', label: 'All Places' },
                  ...places.map((p) => ({ value: p.id, label: p.name }))
                ]}
              />
            </div>
          </FilterPopover>

          <button
            type="button"
            onClick={() => fetchBookings(true)}
            disabled={loading}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-border bg-surface hover:bg-surface-secondary text-text shadow-xs transition-all cursor-pointer disabled:opacity-60 shrink-0"
            title="Refresh Bookings"
            aria-label="Refresh Bookings"
          >
            <RefreshCw className={`w-4 h-4 text-primary ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setFilters((prev) => ({ ...prev, status: '' }))}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            filters.status === ''
              ? 'bg-primary/5 border-primary/40 shadow-xs'
              : 'bg-surface border-border hover:border-primary/30'
          }`}
        >
          <p className="text-xs font-semibold text-text-secondary uppercase">Total Requests</p>
          <p className="text-2xl font-bold text-text mt-1">{summary.total}</p>
        </button>

        <button
          type="button"
          onClick={() => setFilters((prev) => ({ ...prev, status: 'pending' }))}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            filters.status === 'pending'
              ? 'bg-amber-500/10 border-amber-500/40 shadow-xs'
              : 'bg-surface border-border hover:border-amber-500/30'
          }`}
        >
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>Pending Approval</span>
          </p>
          <p className="text-2xl font-bold text-text mt-1">{summary.pending}</p>
        </button>

        <button
          type="button"
          onClick={() => setFilters((prev) => ({ ...prev, status: 'approved' }))}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            filters.status === 'approved'
              ? 'bg-emerald-500/10 border-emerald-500/40 shadow-xs'
              : 'bg-surface border-border hover:border-emerald-500/30'
          }`}
        >
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Approved Slots</span>
          </p>
          <p className="text-2xl font-bold text-text mt-1">{summary.approved}</p>
        </button>

        <button
          type="button"
          onClick={() => setFilters((prev) => ({ ...prev, status: 'rejected' }))}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            filters.status === 'rejected'
              ? 'bg-rose-500/10 border-rose-500/40 shadow-xs'
              : 'bg-surface border-border hover:border-rose-500/30'
          }`}
        >
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 uppercase flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" />
            <span>Rejected</span>
          </p>
          <p className="text-2xl font-bold text-text mt-1">{summary.rejected}</p>
        </button>
      </div>

      {/* Bookings Table */}
      <Table
        columns={[
          {
            header: 'Booking ID',
            key: 'booking_code',
            render: (row) => (
              <div className="whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                    {row.codeLabel || row.booking_code}
                  </span>
                  {row.isGroup && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-border">
                      {row.dayCount} Days
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-text-secondary mt-1" title="Booked On">
                  {formatDateTime(row.createdAt)}
                </p>
              </div>
            )
          },
          {
            header: 'Member',
            key: 'user_name',
            render: (row) => (
              <div className="min-w-[150px]">
                <p className="text-sm font-semibold text-text">{row.user_name}</p>
                {row.user_email ? (
                  <p className="text-[11px] text-text-secondary/80 truncate max-w-[200px]">{row.user_email}</p>
                ) : null}
              </div>
            )
          },
          {
            header: 'Mobile',
            key: 'user_mobile',
            className: 'whitespace-nowrap',
            render: (row) => <span className="text-xs font-medium text-text">{row.user_mobile || '-'}</span>
          },
          {
            header: 'Wadi / Place',
            key: 'place_name',
            render: (row) => (
              <div>
                <p className="text-sm font-semibold text-text">{row.place_name}</p>
                <p className="text-xs text-text-secondary">{row.event_type}</p>
              </div>
            )
          },
          {
            header: 'Date & Slot',
            key: 'booking_date',
            render: (row) => {
              const items = Array.isArray(row.items) ? row.items : [row]
              const visibleItems = items.slice(0, 4)
              const remainingCount = items.length - visibleItems.length
              return (
                <div className="space-y-1.5 min-w-[215px]">
                  {visibleItems.map((it) => {
                    const slotMeta = SLOT_BADGES[it.slot] || {
                      label: it.slot || 'Full Day',
                      cls: 'bg-surface-secondary text-text-secondary border-border'
                    }
                    return (
                      <div key={it.id} className="flex items-center gap-2 whitespace-nowrap">
                        {items.length > 1 && (
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotClass(it.status)}`}
                            title={`Status: ${it.status}`}
                          />
                        )}
                        <span className="text-xs font-bold text-text tabular-nums">
                          {formatBookingDate(it.booking_date)}
                        </span>
                        <span
                          className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md border ${slotMeta.cls}`}
                        >
                          {slotMeta.label}
                        </span>
                      </div>
                    )
                  })}
                  {remainingCount > 0 && (
                    <p className="text-[11px] font-semibold text-primary pl-4">
                      +{remainingCount} more date{remainingCount > 1 ? 's' : ''} (click View)
                    </p>
                  )}
                </div>
              )
            }
          },
          {
            header: 'Notes',
            key: 'notes',
            className: 'min-w-[140px] max-w-[210px]',
            render: (row) =>
              row.notes ? (
                <Tooltip content={row.notes}>
                  <p className="text-xs text-text-secondary line-clamp-1">{row.notes}</p>
                </Tooltip>
              ) : (
                <span className="text-xs text-text-secondary">-</span>
              )
          },
          {
            header: 'Status',
            key: 'status',
            render: (row) => {
              const statusVal = row.overallStatus || row.status
              const breakdown = []
              if (row.overallStatus === 'partial') {
                if (row.approvedCount > 0) breakdown.push(`${row.approvedCount} Approved`)
                if (row.pendingCount > 0) breakdown.push(`${row.pendingCount} Pending`)
                if (row.rejectedCount > 0) breakdown.push(`${row.rejectedCount} Rejected`)
                if (row.cancelledCount > 0) breakdown.push(`${row.cancelledCount} Cancelled`)
              }
              return (
                <div>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${getStatusPillClass(
                      statusVal
                    )}`}
                  >
                    {statusVal === 'partial' ? 'Mixed Status' : statusVal}
                  </span>
                  {breakdown.length > 0 && (
                    <p className="text-[11px] text-text-secondary mt-1 whitespace-nowrap">
                      {breakdown.join(' • ')}
                    </p>
                  )}
                  {row.admin_remarks ? (
                    <p
                      className="text-[11px] text-text-secondary mt-1 max-w-[180px] truncate"
                      title={row.admin_remarks}
                    >
                      Note: {row.admin_remarks}
                    </p>
                  ) : null}
                </div>
              )
            }
          },
          {
            header: 'Actions',
            key: 'actions',
            align: 'left',
            render: (row) => (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openReviewModal(row, 'view')}
                  className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                  title="View Details"
                >
                  <Eye className="w-4 h-4" />
                </button>

                {canEdit && (row.pendingCount > 0 || row.status === 'pending') && (
                  <>
                    <button
                      type="button"
                      onClick={() => openReviewModal(row, 'approved')}
                      className="p-2 text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 rounded-xl transition-all cursor-pointer"
                      title={row.isGroup ? `Approve All Pending (${row.pendingCount})` : 'Approve Booking'}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openReviewModal(row, 'rejected')}
                      className="p-2 text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-xl transition-all cursor-pointer"
                      title={row.isGroup ? `Reject All Pending (${row.pendingCount})` : 'Reject Booking'}
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </>
                )}

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(row)}
                    className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all cursor-pointer"
                    title={row.isGroup ? `Delete All (${row.dayCount} Days)` : 'Delete Booking'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )
          }
        ]}
        data={paginatedRows}
        keyField="groupKey"
        loading={loading}
        emptyState={{
          icon: CalendarCheck,
          title: 'No Booking Requests Found',
          description: 'Member Wadi booking requests submitted from the website will appear here for approval.'
        }}
        pagination={{
          currentPage: safePage,
          totalPages,
          total: groupedRows.length,
          limit,
          loading,
          onPageChange: (next) => {
            setCurrentPage((prev) => (typeof next === 'function' ? next(prev) : next))
          },
          onLimitChange: (newLimit) => {
            setLimit(newLimit)
            setCurrentPage(1)
          }
        }}
      />

      {/* Review / Approve / Reject Modal */}
      <Modal
        isOpen={reviewModal.isOpen}
        maxWidth="max-w-xl"
        title={
          reviewModal.booking?.isGroup
            ? reviewModal.action === 'approved'
              ? `Approve Booking Request (${reviewModal.booking.dayCount} Days)`
              : reviewModal.action === 'rejected'
              ? `Reject Booking Request (${reviewModal.booking.dayCount} Days)`
              : `Booking Request Details (${reviewModal.booking.dayCount} Days)`
            : reviewModal.action === 'approved'
            ? 'Approve Booking Request'
            : reviewModal.action === 'rejected'
            ? 'Reject Booking Request'
            : 'Booking Request Details'
        }
        onClose={() => setReviewModal({ isOpen: false, booking: null, action: 'view', remarks: '' })}
      >
        {reviewModal.booking && (() => {
          const modalItems = Array.isArray(reviewModal.booking.items)
            ? reviewModal.booking.items
            : [reviewModal.booking]
          const pendingItems = modalItems.filter((x) => x.status === 'pending')
          const canBulkApprove = modalItems.some((x) => x.status !== 'cancelled' && x.status !== 'approved')
          const canBulkReject = modalItems.some((x) => x.status !== 'cancelled' && x.status !== 'rejected')

          return (
            <div className="space-y-4 text-sm">
              <div className="rounded-xl border border-border bg-surface-secondary/40 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md">
                      {reviewModal.booking.codeLabel || reviewModal.booking.booking_code}
                    </span>
                    {modalItems.length > 1 && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border text-text">
                        {modalItems.length} Days
                      </span>
                    )}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${getStatusPillClass(
                      reviewModal.booking.overallStatus || reviewModal.booking.status
                    )}`}
                  >
                    {(reviewModal.booking.overallStatus || reviewModal.booking.status) === 'partial'
                      ? 'Mixed Status'
                      : reviewModal.booking.overallStatus || reviewModal.booking.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                  <div className="flex items-center gap-2 text-text">
                    <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>
                      <strong className="font-semibold">Place:</strong> {reviewModal.booking.place_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-text">
                    <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>
                      <strong className="font-semibold">Booked On:</strong> {formatDateTime(reviewModal.booking.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-text">
                    <Users className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>
                      <strong className="font-semibold">Applicant:</strong> {reviewModal.booking.user_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-text">
                    <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>
                      <strong className="font-semibold">Mobile:</strong> {reviewModal.booking.user_mobile}
                    </span>
                  </div>
                  {reviewModal.booking.user_email && (
                    <div className="flex items-center gap-2 text-text sm:col-span-2">
                      <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>
                        <strong className="font-semibold">Email:</strong> {reviewModal.booking.user_email}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-1 border-t border-border/60 text-xs space-y-1 text-text-secondary">
                  <p>
                    <strong className="text-text">Occasion:</strong> {reviewModal.booking.event_type}
                    {reviewModal.booking.guests_count > 0
                      ? ` • Expected Guests: ${reviewModal.booking.guests_count}`
                      : ''}
                  </p>
                  {reviewModal.booking.notes ? (
                    <p>
                      <strong className="text-text">Member Notes:</strong> {reviewModal.booking.notes}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Per-Date Slot Breakdown */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-text-secondary">
                  Requested Date{modalItems.length > 1 ? 's' : ''} &amp; Slot{modalItems.length > 1 ? 's' : ''}
                </p>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                  {modalItems.map((it) => {
                    const slotMeta = SLOT_BADGES[it.slot] || {
                      label: it.slot || 'Full Day',
                      cls: 'bg-surface-secondary text-text-secondary border-border'
                    }
                    return (
                      <div
                        key={it.id}
                        className="rounded-xl border border-border bg-surface px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="text-[11px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                            {it.booking_code}
                          </span>
                          <span className="text-xs font-bold text-text tabular-nums">
                            {formatBookingDate(it.booking_date)}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${slotMeta.cls}`}
                          >
                            {slotMeta.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize border ${
                              STATUS_BADGES[it.status] || STATUS_BADGES.pending
                            }`}
                          >
                            {it.status}
                          </span>
                        </div>

                        {canEdit && modalItems.length > 1 && it.status !== 'cancelled' && (
                          <div className="flex items-center gap-1 shrink-0">
                            {it.status !== 'approved' && (
                              <button
                                type="button"
                                disabled={updating}
                                onClick={() => handleSingleItemStatus(it, 'approved')}
                                className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 border border-emerald-500/25 text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                title={`Approve ${formatBookingDate(it.booking_date)}`}
                              >
                                Approve
                              </button>
                            )}
                            {it.status !== 'rejected' && (
                              <button
                                type="button"
                                disabled={updating}
                                onClick={() => handleSingleItemStatus(it, 'rejected')}
                                className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 border border-rose-500/25 text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                title={`Reject ${formatBookingDate(it.booking_date)}`}
                              >
                                Reject
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {canEdit && modalItems.some((x) => x.status !== 'cancelled') && (
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                    Admin Remarks (Optional{modalItems.length > 1 ? ' — applies to updated dates' : ''})
                  </label>
                  <textarea
                    rows={2}
                    value={reviewModal.remarks}
                    onChange={(e) => setReviewModal((prev) => ({ ...prev, remarks: e.target.value }))}
                    placeholder="Add confirmation instructions or reason for rejection..."
                    className="w-full rounded-xl border border-border bg-input-bg px-3 py-2 text-sm text-text outline-none focus:border-primary resize-none"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  variant="secondary"
                  onClick={() => setReviewModal({ isOpen: false, booking: null, action: 'view', remarks: '' })}
                  disabled={updating}
                >
                  Close
                </Button>

                {canEdit && canBulkReject && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusSubmit('rejected')}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {updating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>
                      {modalItems.length > 1
                        ? pendingItems.length > 0
                          ? `Reject All Pending (${pendingItems.length})`
                          : `Reject All (${modalItems.length})`
                        : 'Reject'}
                    </span>
                  </button>
                )}

                {canEdit && canBulkApprove && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusSubmit('approved')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {updating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>
                      {modalItems.length > 1
                        ? pendingItems.length > 0
                          ? `Approve All Pending (${pendingItems.length})`
                          : `Approve All (${modalItems.length})`
                        : 'Approve & Book Slot'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )
        })()}
      </Modal>
    </div>
  )
}
