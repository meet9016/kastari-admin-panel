'use client'

import React, { useCallback, useContext, useEffect, useState } from 'react'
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
  Loader2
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
import useDebounce from '../hooks/useDebounce'

const STATUS_BADGES = {
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  rejected: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  cancelled: 'bg-slate-500/10 text-slate-500 border-slate-500/20'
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

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(BOOKING_ENDPOINTS.ADMIN_LIST, {
        params: {
          search: debouncedSearch || undefined,
          status: filters.status || undefined,
          place_id: filters.place_id || undefined
        }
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

  const openReviewModal = (booking, action = 'view') => {
    setReviewModal({
      isOpen: true,
      booking,
      action,
      remarks: booking.admin_remarks || ''
    })
  }

  const handleStatusSubmit = async (targetStatus) => {
    const booking = reviewModal.booking
    if (!booking) return
    setUpdating(true)
    try {
      const res = await api.patch(
        BOOKING_ENDPOINTS.ADMIN_STATUS(booking.id),
        {
          status: targetStatus,
          admin_remarks: reviewModal.remarks.trim()
        },
        { headers: { 'Content-Type': 'application/json' } }
      )
      toast.success(
        res.data?.message ||
          (targetStatus === 'approved' ? 'Booking approved & slot locked!' : 'Booking rejected')
      )
      setReviewModal({ isOpen: false, booking: null, action: 'view', remarks: '' })
      fetchBookings()
    } catch (_) {
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async (row) => {
    if (!await confirm(`Delete booking ${row.booking_code} (${row.user_name})?`)) return
    try {
      await api.delete(BOOKING_ENDPOINTS.ADMIN_DELETE(row.id))
      toast.success('Booking deleted')
      fetchBookings()
    } catch (_) {}
  }

  const activeFilterCount = [filters.status, filters.place_id].filter(Boolean).length

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Wadi Bookings</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Review member booking requests and approve or reject date slots.
          </p>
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

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search booking ID, member name, phone, place..."
          className="w-full sm:max-w-md"
        />

        <div className="flex items-center gap-2 self-end sm:self-auto">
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
        </div>
      </div>

      {/* Bookings Table */}
      <Table
        columns={[
          {
            header: 'Booking ID',
            key: 'booking_code',
            render: (row) => (
              <div>
                <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                  {row.booking_code}
                </span>
                <p className="text-[11px] text-text-secondary mt-1">
                  {formatDate(row.createdAt)}
                </p>
              </div>
            )
          },
          {
            header: 'Member',
            key: 'user_name',
            render: (row) => (
              <div className="min-w-[160px]">
                <p className="text-sm font-semibold text-text">{row.user_name}</p>
                <p className="text-xs text-text-secondary">{row.user_mobile}</p>
                {row.user_email ? (
                  <p className="text-[11px] text-text-secondary/80 truncate max-w-[200px]">{row.user_email}</p>
                ) : null}
              </div>
            )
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
            render: (row) => (
              <div>
                <p className="text-sm font-bold text-text">{formatDate(row.booking_date)}</p>
                <span className="inline-block mt-0.5 text-[11px] font-medium px-2 py-0.5 rounded bg-surface-secondary text-text-secondary">
                  {row.slot}
                </span>
              </div>
            )
          },
          {
            header: 'Status',
            key: 'status',
            render: (row) => (
              <div>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                    STATUS_BADGES[row.status] || STATUS_BADGES.pending
                  }`}
                >
                  {row.status}
                </span>
                {row.admin_remarks ? (
                  <p className="text-[11px] text-text-secondary mt-1 max-w-[180px] truncate" title={row.admin_remarks}>
                    Note: {row.admin_remarks}
                  </p>
                ) : null}
              </div>
            )
          },
          {
            header: 'Actions',
            key: 'actions',
            align: 'left',
            render: (row) => (
              <div className="flex items-center gap-1.5">
                {canEdit && row.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => openReviewModal(row, 'approved')}
                      className="p-2 text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 rounded-xl transition-all cursor-pointer"
                      title="Approve Booking"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openReviewModal(row, 'rejected')}
                      className="p-2 text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-xl transition-all cursor-pointer"
                      title="Reject Booking"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => openReviewModal(row, 'view')}
                  className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                  title="View Details"
                >
                  <Eye className="w-4 h-4" />
                </button>

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(row)}
                    className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all cursor-pointer"
                    title="Delete Booking"
                  >
                    <Trash2 className="w-4 h-4" />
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
          icon: CalendarCheck,
          title: 'No Booking Requests Found',
          description: 'Member Wadi booking requests submitted from the website will appear here for approval.'
        }}
      />

      {/* Review / Approve / Reject Modal */}
      <Modal
        isOpen={reviewModal.isOpen}
        maxWidth="max-w-lg"
        title={
          reviewModal.action === 'approved'
            ? 'Approve Booking Request'
            : reviewModal.action === 'rejected'
            ? 'Reject Booking Request'
            : 'Booking Request Details'
        }
        onClose={() => setReviewModal({ isOpen: false, booking: null, action: 'view', remarks: '' })}
      >
        {reviewModal.booking && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-border bg-surface-secondary/40 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md">
                  {reviewModal.booking.booking_code}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                    STATUS_BADGES[reviewModal.booking.status] || STATUS_BADGES.pending
                  }`}
                >
                  {reviewModal.booking.status}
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
                  <CalendarCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>
                    <strong className="font-semibold">Date:</strong> {formatDate(reviewModal.booking.booking_date)} ({reviewModal.booking.slot})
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

            {canEdit && reviewModal.booking.status !== 'cancelled' && (
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                  Admin Remarks (Optional)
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

              {canEdit && reviewModal.booking.status !== 'cancelled' && (
                <>
                  {reviewModal.booking.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusSubmit('rejected')}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                    >
                      {updating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                      <span>Reject</span>
                    </button>
                  )}
                  {reviewModal.booking.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusSubmit('approved')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                    >
                      {updating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>Approve &amp; Book Slot</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
