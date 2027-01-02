'use client'

import React, { useCallback, useContext, useEffect, useState } from 'react'
import { Heart, Plus, Edit2, Trash2, IndianRupee } from 'lucide-react'
import api, { assetUrl, formatDate } from '../lib/api'
import { DONOR_ENDPOINTS } from '../utils/endpoints'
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
import FileDropzone from '../components/common/FileDropzone'
import useDebounce from '../hooks/useDebounce'
import useLocationMaster from '../hooks/useLocationMaster'

const PAYMENT_BADGES = {
  verified: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  received: 'bg-sky-500/10 text-sky-600 border-sky-500/20',
  pending: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  cancelled: 'bg-rose-500/10 text-rose-600 border-rose-500/20'
}

const DONATION_TYPES = ['UPI', 'Cash', 'Bank Transfer', 'Cheque', 'Online', 'In-Kind']
const DONATION_PURPOSES = ['General Fund', 'Education / Scholarship', 'Medical / Health Camp', 'Samuh Lagan', 'Wadi Development', 'Food / Annadaan', 'Other']

const emptyDonor = {
  donor_name: '',
  phone: '',
  city: '',
  amount: '',
  donation_type: 'UPI',
  purpose: 'General Fund',
  donation_date: new Date().toISOString().slice(0, 10),
  reference_no: '',
  notes: '',
  payment_status: 'received',
  image: null,
  remove_image: false
}

export default function DonorsRequestsManager() {
  const { user } = useContext(AuthContext)
  const canAdd = hasPermission(user, 'donors-requests.add')
  const canEdit = hasPermission(user, 'donors-requests.edit')
  const canDelete = hasPermission(user, 'donors-requests.delete')
  const { cityOptions } = useLocationMaster()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [saving, setSaving] = useState(false)

  // Donors state
  const [donors, setDonors] = useState([])
  const [donorSummary, setDonorSummary] = useState({ total_donations: 0, total_amount: 0, verified_count: 0, pending_count: 0 })
  const [currentPage, setCurrentPage] = useState(1)
  const [limit, setLimit] = useState(15)
  const [pagination, setPagination] = useState({ total: 0, currentPage: 1, totalPages: 1, limit: 15 })
  const [donorLoading, setDonorLoading] = useState(false)
  const [donorModal, setDonorModal] = useState(false)
  const [donorId, setDonorId] = useState('')
  const [existingImage, setExistingImage] = useState('')
  const [donorForm, setDonorForm] = useState(emptyDonor)

  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearch])

  const fetchDonors = useCallback(async () => {
    try {
      setDonorLoading(true)
      const res = await api.get(DONOR_ENDPOINTS.GET_LIST, {
        params: { search: debouncedSearch || undefined, page: currentPage, limit }
      })
      const payload = res.data?.data || {}
      const items = Array.isArray(payload.items) ? payload.items : []
      setDonors(items)
      if (payload.summary) setDonorSummary(payload.summary)
      const pg = res.data?.pagination || payload.pagination
      if (pg) {
        setPagination({
          total: Number(pg.total ?? items.length),
          currentPage: Number(pg.currentPage ?? pg.page ?? currentPage),
          totalPages: Number(pg.totalPages ?? 1),
          limit: Number(pg.limit ?? limit)
        })
      } else {
        setPagination({ total: items.length, currentPage, totalPages: 1, limit })
      }
    } catch (_) {
      setDonors([])
    } finally {
      setDonorLoading(false)
    }
  }, [debouncedSearch, currentPage, limit])

  useEffect(() => {
    fetchDonors()
  }, [fetchDonors])

  const handleSaveDonor = async (e) => {
    e.preventDefault()
    if (!donorForm.donor_name.trim() || donorForm.amount === '') {
      toast.error('Donor name and amount are required')
      return
    }
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(donorForm).forEach(([k, v]) => {
        if (k === 'image') {
          if (v instanceof File) fd.append('image', v)
        } else if (v !== undefined && v !== null) {
          fd.append(k, String(v))
        }
      })
      if (donorId) {
        await api.put(DONOR_ENDPOINTS.UPDATE(donorId), fd)
        toast.success('Donation updated')
      } else {
        await api.post(DONOR_ENDPOINTS.CREATE, fd)
        toast.success('Donation recorded')
      }
      setDonorModal(false)
      fetchDonors()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteDonor = async (row) => {
    if (!await confirm(`Delete donation ${row.receipt_no} (${row.donor_name})?`)) return
    try {
      await api.delete(DONOR_ENDPOINTS.DELETE(row.id))
      toast.success('Donation deleted')
      fetchDonors()
    } catch (_) {}
  }

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Donors</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Track community donations &amp; receipts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            wrapperClassName="relative w-full sm:w-72"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt, donor, purpose..."
          />
          {canAdd && (
            <Button
              onClick={() => { setDonorId(''); setExistingImage(''); setDonorForm(emptyDonor); setDonorModal(true) }}
              icon={<Plus className="w-4 h-4" />}
            >
              Record Donation
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-border bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-text-secondary">Total Raised</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 flex items-center gap-1">
              <IndianRupee className="w-5 h-5" />
              {Number(donorSummary.total_amount || 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-text-secondary">Donations Count</p>
            <p className="text-2xl font-bold text-text mt-1">{donorSummary.total_donations}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-emerald-600">Received / Verified</p>
            <p className="text-2xl font-bold text-text mt-1">{donorSummary.verified_count}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-amber-600">Pending</p>
            <p className="text-2xl font-bold text-text mt-1">{donorSummary.pending_count}</p>
          </div>
        </div>

        <Table
          className="!min-h-0 sm:!min-h-0 lg:!h-auto"
          stickyHeader={false}
          columns={[
            {
              header: 'Receipt',
              key: 'receipt_no',
              render: (row) => (
                <div>
                  <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">{row.receipt_no}</span>
                  <p className="text-[11px] text-text-secondary mt-1">{formatDate(row.donation_date)}</p>
                </div>
              )
            },
            {
              header: 'Donor',
              key: 'donor_name',
              render: (row) => (
                <div className="flex items-center gap-3 min-w-[180px]">
                  {row.image ? (
                    <img src={assetUrl(row.image)} alt={row.donor_name} className="w-10 h-10 rounded-full object-cover border border-border shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                      {(row.donor_name || 'D').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-text truncate">{row.donor_name}</p>
                    <p className="text-xs text-text-secondary">{row.phone || row.city || '-'}</p>
                  </div>
                </div>
              )
            },
            {
              header: 'Amount & Mode',
              key: 'amount',
              render: (row) => (
                <div>
                  <p className="font-bold text-emerald-600">₹{Number(row.amount || 0).toLocaleString('en-IN')}</p>
                  <p className="text-xs text-text-secondary">{row.donation_type}</p>
                </div>
              )
            },
            {
              header: 'Purpose',
              key: 'purpose',
              render: (row) => <span className="text-xs text-text font-medium">{row.purpose}</span>
            },
            {
              header: 'Actions',
              key: 'actions',
              render: (row) => (
                <div className="flex items-center gap-1.5">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setDonorId(row.id)
                        setExistingImage(row.image || '')
                        setDonorForm({
                          ...emptyDonor,
                          ...row,
                          donation_date: row.donation_date ? new Date(row.donation_date).toISOString().slice(0, 10) : '',
                          image: null,
                          remove_image: false
                        })
                        setDonorModal(true)
                      }}
                      className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl cursor-pointer"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={() => handleDeleteDonor(row)} className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl cursor-pointer" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )
            }
          ]}
          data={donors}
          keyField="id"
          loading={donorLoading}
          emptyState={{
            icon: Heart,
            title: 'No Donations Recorded',
            description: 'Start recording donor contributions and generate receipt numbers.',
            actionLabel: canAdd ? 'Record Donation' : undefined,
            onAction: canAdd ? () => { setDonorId(''); setExistingImage(''); setDonorForm(emptyDonor); setDonorModal(true) } : undefined
          }}
          pagination={{
            currentPage: pagination.currentPage,
            totalPages: pagination.totalPages,
            total: pagination.total,
            limit: pagination.limit,
            loading: donorLoading,
            onPageChange: (next) => {
              setCurrentPage((prev) => (typeof next === 'function' ? next(prev) : next))
            },
            onLimitChange: (newLimit) => {
              setLimit(newLimit)
              setCurrentPage(1)
            }
          }}
        />
      </div>

      {/* Donor Modal */}
      <Modal isOpen={donorModal} onClose={() => setDonorModal(false)} title={donorId ? 'Edit Donation' : 'Record Donation'} maxWidth="max-w-2xl">
        <form onSubmit={handleSaveDonor} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Donor Name" required value={donorForm.donor_name} onChange={(e) => setDonorForm((p) => ({ ...p, donor_name: e.target.value }))} />
            <Input label="Amount (INR)" required type="number" min="0" value={donorForm.amount} onChange={(e) => setDonorForm((p) => ({ ...p, amount: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Donation Mode" searchable={false} value={donorForm.donation_type} onChange={(v) => setDonorForm((p) => ({ ...p, donation_type: v }))} options={DONATION_TYPES.map((t) => ({ value: t, label: t }))} />
            <Select label="Purpose" value={donorForm.purpose} onChange={(v) => setDonorForm((p) => ({ ...p, purpose: v }))} options={DONATION_PURPOSES.map((t) => ({ value: t, label: t }))} />
            <Input label="Date" type="date" value={donorForm.donation_date} onChange={(e) => setDonorForm((p) => ({ ...p, donation_date: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Phone" type="tel" value={donorForm.phone} onChange={(e) => setDonorForm((p) => ({ ...p, phone: e.target.value }))} />
            <Select label="City" placeholder="Select City" value={donorForm.city} onChange={(v) => setDonorForm((p) => ({ ...p, city: v }))} options={cityOptions} />
            <Input label="UTR / Reference ID" value={donorForm.reference_no} onChange={(e) => setDonorForm((p) => ({ ...p, reference_no: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <div className="sm:col-span-2">
              <Input type="textarea" rows={4} label="Notes" value={donorForm.notes} onChange={(e) => setDonorForm((p) => ({ ...p, notes: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-secondary mb-1.5">Donor Image</label>
              <FileDropzone
                accept="image/*"
                onFilesSelected={(files) => setDonorForm((p) => ({ ...p, image: files[0] || null, remove_image: false }))}
                label="Upload Image"
                previews={[
                  ...(existingImage && !donorForm.remove_image
                    ? [{ url: assetUrl(existingImage), onRemove: () => setDonorForm((p) => ({ ...p, remove_image: true })) }]
                    : []),
                  ...(donorForm.image instanceof File
                    ? [{ url: URL.createObjectURL(donorForm.image), onRemove: () => setDonorForm((p) => ({ ...p, image: null })) }]
                    : [])
                ]}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setDonorModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving}>{donorId ? 'Update' : 'Save Donation'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
