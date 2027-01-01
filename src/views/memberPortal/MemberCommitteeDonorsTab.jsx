'use client'

import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { IndianRupee, Users, Heart } from 'lucide-react'
import api, { assetUrl, formatDate } from '../../lib/api'
import { AuthContext } from '../../context/AuthContext'
import { MEMBER_PORTAL_ENDPOINTS } from '../../utils/endpoints'
import useLocationMaster from '../../hooks/useLocationMaster'
import SearchInput from '../../components/common/SearchInput'
import Table from '../../components/common/Table'
import FilterPopover from '../../components/common/FilterPopover'
import ImagePreviewModal from '../../components/common/ImagePreviewModal'

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-border bg-input-bg text-sm text-text placeholder:text-text-secondary/60 outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all'
const labelCls = 'block text-xs font-semibold text-text-secondary mb-1.5'

const formatCommitteeType = (cat) => {
  const raw = String(cat || '').trim()
  if (!raw) return 'Other'
  return raw
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => (w.toLowerCase() === 'and' ? '&' : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}

export default function MemberCommitteeDonorsTab({ section = 'committee' }) {
  const { user } = useContext(AuthContext)
  const currentUserId = String(user?.id || user?._id || '')
  const { cityOptions } = useLocationMaster()
  const [data, setData] = useState({ committee: [], donors: [], venues: [] })
  const [loading, setLoading] = useState(false)
  const [committeeSearch, setCommitteeSearch] = useState('')
  const [committeeType, setCommitteeType] = useState('all')
  const [previewImg, setPreviewImg] = useState({ url: '', title: '' })

  // Donations filters & pagination state
  const [donSearch, setDonSearch] = useState('')
  const [donFilterOpen, setDonFilterOpen] = useState(false)
  const [donFilters, setDonFilters] = useState({ purpose: '', donation_type: '', city: '' })
  const [draftDonFilters, setDraftDonFilters] = useState({ purpose: '', donation_type: '', city: '' })
  const [donPage, setDonPage] = useState(1)
  const [donLimit, setDonLimit] = useState(15)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(MEMBER_PORTAL_ENDPOINTS.COMMITTEE_DONORS)
      setData(res.data?.data || { committee: [], donors: [], venues: [] })
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    setDonPage(1)
  }, [donSearch, donFilters.purpose, donFilters.donation_type, donFilters.city])

  const committeeTypes = useMemo(() => {
    const counts = {}
    ;(data.committee || []).forEach((m) => {
      const key = String(m.category || 'other').trim()
      counts[key] = (counts[key] || 0) + 1
    })
    return [
      { key: 'all', label: 'All', count: (data.committee || []).length },
      ...Object.entries(counts).map(([key, count]) => ({
        key,
        label: formatCommitteeType(key),
        count
      }))
    ]
  }, [data.committee])

  const filteredCommittee = useMemo(() => {
    const q = committeeSearch.trim().toLowerCase()
    return (data.committee || []).filter((m) => {
      const cat = String(m.category || 'other').trim()
      const typeOk = committeeType === 'all' || cat === committeeType
      const searchOk =
        !q ||
        `${m.name || ''} ${m.designation || ''} ${formatCommitteeType(cat)}`.toLowerCase().includes(q)
      return typeOk && searchOk
    })
  }, [data.committee, committeeType, committeeSearch])

  const donFilterCount = [donFilters.purpose, donFilters.donation_type, donFilters.city].filter(Boolean).length

  const filteredDonors = useMemo(() => {
    const q = donSearch.trim().toLowerCase()
    return (data.donors || []).filter((d) => {
      const purposeOk = !donFilters.purpose || d.purpose === donFilters.purpose
      const modeOk = !donFilters.donation_type || d.donation_type === donFilters.donation_type
      const cityOk = !donFilters.city || String(d.city || '').toLowerCase() === donFilters.city.toLowerCase()
      const searchOk = !q || `${d.receipt_no || ''} ${d.donor_name || ''} ${d.purpose || ''} ${d.city || ''} ${d.donation_type || ''}`.toLowerCase().includes(q)
      return purposeOk && modeOk && cityOk && searchOk
    })
  }, [data.donors, donSearch, donFilters])

  const donTotalPages = Math.max(1, Math.ceil(filteredDonors.length / donLimit))
  const safeDonPage = Math.min(donPage, donTotalPages)
  const paginatedDonors = useMemo(
    () => filteredDonors.slice((safeDonPage - 1) * donLimit, safeDonPage * donLimit),
    [filteredDonors, safeDonPage, donLimit]
  )

  const filteredDonorsTotal = useMemo(
    () => filteredDonors.reduce((sum, d) => sum + Number(d.amount || 0), 0),
    [filteredDonors]
  )
  const pageDonorsTotal = useMemo(
    () => paginatedDonors.reduce((sum, d) => sum + Number(d.amount || 0), 0),
    [paginatedDonors]
  )

  const donorColumns = useMemo(() => [
    {
      key: 'receipt_no',
      header: 'Receipt No',
      className: 'whitespace-nowrap',
      render: (d) => (
        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold">
          {d.receipt_no || '-'}
        </span>
      )
    },
    {
      key: 'donor_name',
      header: 'Donor',
      render: (d) => {
        const mine = Boolean(d.is_mine) || (Boolean(currentUserId) && String(d.user_id || '') === currentUserId)
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            {d.image ? (
              <button
                type="button"
                onClick={() => setPreviewImg({ url: assetUrl(d.image), title: d.donor_name || 'Donor Photo' })}
                className="rounded-full shrink-0 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-primary/40 hover:ring-2 hover:ring-primary/40 transition-all"
                title="Click to preview photo"
              >
                <img src={assetUrl(d.image)} alt={d.donor_name} className="w-9 h-9 rounded-full object-cover border border-border" />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 font-bold text-xs flex items-center justify-center shrink-0">
                {(d.donor_name || 'D').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-text truncate">{d.donor_name || '-'}</span>
              {mine && (
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-[10px] font-bold shrink-0">
                  Mine
                </span>
              )}
            </div>
          </div>
        )
      }
    },
    {
      key: 'amount',
      header: 'Amount',
      className: 'whitespace-nowrap',
      render: (d) => (
        <span className="inline-flex items-center font-bold text-emerald-600 text-sm">
          <IndianRupee className="w-3.5 h-3.5" />
          {Number(d.amount || 0).toLocaleString('en-IN')}
        </span>
      )
    },
    {
      key: 'purpose',
      header: 'Purpose',
      className: 'whitespace-nowrap',
      render: (d) => (
        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-surface-secondary text-text text-xs font-semibold">
          {d.purpose || 'General Fund'}
        </span>
      )
    },
    {
      key: 'donation_type',
      header: 'Mode',
      className: 'whitespace-nowrap',
      render: (d) => <span className="text-xs font-medium text-text-secondary">{d.donation_type || '-'}</span>
    },
    {
      key: 'city',
      header: 'City',
      className: 'whitespace-nowrap',
      render: (d) => <span className="text-xs text-text-secondary">{d.city || '-'}</span>
    },
    {
      key: 'donation_date',
      header: 'Date',
      className: 'whitespace-nowrap',
      render: (d) => <span className="text-xs text-text-secondary">{d.donation_date ? formatDate(d.donation_date) : '-'}</span>
    }
  ], [currentUserId])

  if (section === 'donors') {
    return (
      <div className="space-y-4 animate-slide-up">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text tracking-tight">Donations</h2>
            <p className="text-sm text-text-secondary mt-0.5">View all donations contributed by community members and admin.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput
              wrapperClassName="relative w-full sm:w-72"
              value={donSearch}
              onChange={(e) => setDonSearch(e.target.value)}
              placeholder="Search donor, receipt, purpose..."
            />

            <FilterPopover
              isOpen={donFilterOpen}
              onToggle={() => {
                if (!donFilterOpen) setDraftDonFilters(donFilters)
                setDonFilterOpen((p) => !p)
              }}
              onClose={() => setDonFilterOpen(false)}
              title="Filter Donations"
              activeCount={donFilterCount}
              onClear={() => {
                const empty = { purpose: '', donation_type: '', city: '' }
                setDraftDonFilters(empty)
                setDonFilters(empty)
              }}
              onApply={() => setDonFilters(draftDonFilters)}
              width="w-[260px] sm:w-[280px]"
            >
              <div>
                <label className={labelCls}>Purpose</label>
                <select className={inputCls} value={draftDonFilters.purpose} onChange={(e) => setDraftDonFilters((p) => ({ ...p, purpose: e.target.value }))}>
                  <option value="">All Purposes</option>
                  {['General Fund', 'Education / Scholarship', 'Medical / Health Camp', 'Samuh Lagan', 'Wadi Development', 'Food / Annadaan'].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Payment Mode</label>
                <select className={inputCls} value={draftDonFilters.donation_type} onChange={(e) => setDraftDonFilters((p) => ({ ...p, donation_type: e.target.value }))}>
                  <option value="">All Modes</option>
                  {['UPI', 'Cash', 'Bank Transfer', 'Cheque', 'Online'].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>City</label>
                <select className={inputCls} value={draftDonFilters.city} onChange={(e) => setDraftDonFilters((p) => ({ ...p, city: e.target.value }))}>
                  <option value="">All Cities</option>
                  {cityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </FilterPopover>
          </div>
        </div>

        <Table
          columns={donorColumns}
          data={paginatedDonors}
          loading={loading}
          showSkeleton
          disableMobileCard
          stickyHeader={false}
          selectable={false}
          hasStatusColumn={false}
          className="!min-h-0 sm:!min-h-0 lg:!h-auto"
          emptyState={{
            icon: Heart,
            title: 'No donations found',
            description: donSearch || donFilterCount > 0 ? 'Try changing your search or filters.' : 'No donations have been added yet.'
          }}
          pagination={{
            currentPage: safeDonPage,
            totalPages: donTotalPages,
            total: filteredDonors.length,
            limit: donLimit,
            loading,
            onPageChange: (next) => setDonPage((prev) => (typeof next === 'function' ? next(prev) : next)),
            onLimitChange: (newLimit) => {
              setDonLimit(newLimit)
              setDonPage(1)
            }
          }}
        />

        {filteredDonors.length > 0 && (
          <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="h-1 w-full bg-gradient-to-r from-emerald-500 to-teal-500" />
            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center shrink-0">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-text">Total Donations Subtotal</p>
                    <span className="px-2 py-0.5 rounded-full bg-surface-secondary border border-border text-[11px] font-semibold text-text-secondary">
                      {filteredDonors.length} record{filteredDonors.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {donSearch || donFilterCount > 0
                      ? 'Calculated based on active search and filters'
                      : 'Combined total of all community contributions'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-border/60">
                {donTotalPages > 1 && (
                  <div className="text-left sm:text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">This Page</p>
                    <p className="text-sm font-bold text-text mt-0.5">
                      ₹{pageDonorsTotal.toLocaleString('en-IN')}
                    </p>
                  </div>
                )}
                <div className={donTotalPages > 1 ? 'sm:pl-5 sm:border-l border-border/70 text-right' : 'text-right'}>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Total Subtotal</p>
                  <p className="text-2xl font-extrabold text-emerald-600 tracking-tight leading-none mt-1">
                    ₹{filteredDonorsTotal.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <ImagePreviewModal
          isOpen={Boolean(previewImg.url)}
          imageUrl={previewImg.url}
          title={previewImg.title}
          onClose={() => setPreviewImg({ url: '', title: '' })}
        />
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Committee &amp; Trustees</h2>
          <p className="text-sm text-text-secondary mt-0.5">Authorized managing committee members and trustees of the Samaj.</p>
        </div>
        <SearchInput
          wrapperClassName="relative w-full sm:w-72"
          value={committeeSearch}
          onChange={(e) => setCommitteeSearch(e.target.value)}
          placeholder="Search name, designation..."
        />
      </div>

      {/* Dynamic Committee Type Filter Pills */}
      {committeeTypes.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {committeeTypes.map((t) => {
            const active = committeeType === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setCommitteeType(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  active ? 'bg-white/20 text-white' : 'bg-surface-secondary text-text-secondary'
                }`}>
                  {t.count}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCommittee.length === 0 ? (
          <div className="col-span-full bg-surface border border-border rounded-2xl p-10 text-center text-sm text-text-secondary">
            {committeeSearch || committeeType !== 'all'
              ? 'No committee members match your search or filter.'
              : 'No committee members listed.'}
          </div>
        ) : filteredCommittee.map((m) => (
          <div key={m.id} className="bg-surface border border-border rounded-2xl p-4 shadow-sm hover:border-primary/30 transition-all flex items-center gap-3.5">
            {m.image ? (
              <button
                type="button"
                onClick={() => setPreviewImg({ url: assetUrl(m.image), title: m.name || 'Committee Member' })}
                className="rounded-full shrink-0 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-primary/40 hover:ring-2 hover:ring-primary/40 transition-all"
                title="Click to preview photo"
              >
                <img src={assetUrl(m.image)} alt={m.name} className="w-12 h-12 rounded-full object-cover border border-border" />
              </button>
            ) : (
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">
                {(m.name || 'M').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="font-bold text-text truncate">{m.name}</p>
              {m.designation && <p className="text-xs text-primary font-semibold truncate">{m.designation}</p>}
              {m.category && (
                <span className="inline-flex mt-1 px-2 py-0.5 rounded-full bg-surface-secondary text-text-secondary text-[10px] font-semibold">
                  {formatCommitteeType(m.category)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <ImagePreviewModal
        isOpen={Boolean(previewImg.url)}
        imageUrl={previewImg.url}
        title={previewImg.title}
        onClose={() => setPreviewImg({ url: '', title: '' })}
      />
    </div>
  )
}
