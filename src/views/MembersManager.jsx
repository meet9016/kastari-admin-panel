'use client'

import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  UserCheck,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Eye,
  Users,
  ChevronRight,
  ChevronDown
} from 'lucide-react'
import api, { assetUrl, formatDate } from '../lib/api'
import { MEMBER_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import { buildMemberTree, flattenMemberTree } from '../utils/memberTree'
import { AuthContext } from '../context/AuthContext'
import { hasPermission } from '../lib/permissions'
import Modal from '../components/Modal'
import Table from '../components/common/Table'
import SearchInput from '../components/common/SearchInput'
import FilterPopover from '../components/common/FilterPopover'
import Select from '../components/common/Select'
import Button from '../components/common/Button'
import Switch from '../components/common/Switch'
import Input from '../components/common/Input'
import FileDropzone from '../components/common/FileDropzone'
import useDebounce from '../hooks/useDebounce'
import useLocationMaster from '../hooks/useLocationMaster'

const REG_BADGES = {
  approved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  pending_review: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  in_progress: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  needs_correction: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  rejected: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
}

const REG_LABELS = {
  approved: 'Approved',
  pending_review: 'Pending Review',
  in_progress: 'In Progress',
  needs_correction: 'Needs Correction',
  rejected: 'Rejected'
}

const emptyMemberForm = {
  first_name: '',
  middle_name: '',
  last_name: '',
  number: '',
  email: '',
  gender: 'Male',
  dob: '',
  blood_group: '',
  marital_status: 'Unmarried',
  peta_jati: '',
  father_husband_name: '',
  relation: 'Self',
  familyHead: true,
  parent_member_id: '',
  occupation: '',
  address: '',
  village: '',
  country: '',
  state: '',
  city: '',
  pincode: '',
  registration_status: 'approved',
  status: 1,
  password: '',
  profile_image: null,
  remove_image: false
}

export default function MembersManager() {
  const { user } = useContext(AuthContext)
  const canAdd = hasPermission(user, 'members.add')
  const canEdit = hasPermission(user, 'members.edit')
  const canDelete = hasPermission(user, 'members.delete')
  const { countryOptions, getStateOptions, getCityOptions } = useLocationMaster()

  const [activeTab, setActiveTab] = useState('all') // 'all' | 'approvals'
  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState({ total: 0, approved: 0, pending: 0, rejected: 0, needs_correction: 0, active: 0 })
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, total: 0, limit: 15 })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [filters, setFilters] = useState({ registration_status: '', status: '', gender: '' })
  const [draftFilters, setDraftFilters] = useState({ registration_status: '', status: '', gender: '' })
  const [showFilters, setShowFilters] = useState(false)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [existingImage, setExistingImage] = useState('')
  const [formData, setFormData] = useState(emptyMemberForm)
  const [fieldErrors, setFieldErrors] = useState({})

  const [reviewModal, setReviewModal] = useState({ isOpen: false, member: null, action: 'view', remarks: '' })
  const [reviewing, setReviewing] = useState(false)
  const [expandedHeads, setExpandedHeads] = useState(() => new Set())
  const [treePage, setTreePage] = useState(1)
  const [treeLimit, setTreeLimit] = useState(15)

  const fetchMembers = useCallback(async (page = pagination.currentPage, limit = pagination.limit) => {
    try {
      setLoading(true)
      const isTreeTab = activeTab === 'all'
      const effectiveRegStatus = activeTab === 'approvals'
        ? (filters.registration_status || 'pending_review')
        : filters.registration_status

      const res = await api.get(MEMBER_ENDPOINTS.GET_LIST, {
        params: {
          page: isTreeTab ? 1 : page,
          limit: isTreeTab ? 1000 : limit,
          tree: isTreeTab ? 'true' : undefined,
          search: debouncedSearch || undefined,
          registration_status: effectiveRegStatus || undefined,
          status: filters.status !== '' ? filters.status : undefined,
          gender: filters.gender || undefined
        }
      })
      const payload = res.data?.data || {}
      setRows(Array.isArray(payload.items) ? payload.items : [])
      if (payload.summary) setSummary(payload.summary)
      const pg = res.data?.pagination || {}
      setPagination({
        currentPage: pg.page || pg.currentPage || page,
        totalPages: pg.totalPages || 1,
        total: pg.total || 0,
        limit: pg.limit || limit
      })
    } catch (_) {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [activeTab, debouncedSearch, filters.registration_status, filters.status, filters.gender, pagination.currentPage, pagination.limit])

  useEffect(() => {
    setTreePage(1)
    fetchMembers(1, pagination.limit)
  }, [activeTab, debouncedSearch, filters.registration_status, filters.status, filters.gender])

  const memberTree = useMemo(() => buildMemberTree(rows), [rows])

  const toggleExpandHead = useCallback((key) => {
    setExpandedHeads((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const treeTotalPages = Math.max(1, Math.ceil(memberTree.totalRoots / treeLimit))
  const safeTreePage = Math.min(treePage, treeTotalPages)
  const displayRows = useMemo(() => {
    if (activeTab !== 'all') return rows
    const start = (safeTreePage - 1) * treeLimit
    const pageRoots = memberTree.roots.slice(start, start + treeLimit)
    return flattenMemberTree(pageRoots, expandedHeads, Boolean(debouncedSearch.trim()))
  }, [activeTab, rows, memberTree.roots, safeTreePage, treeLimit, expandedHeads, debouncedSearch])

  const openCreate = () => {
    setSelectedId('')
    setExistingImage('')
    setFormData(emptyMemberForm)
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const openEdit = (row) => {
    setSelectedId(row.id)
    setExistingImage(row.profile_image || '')
    setFormData({
      first_name: row.first_name || '',
      middle_name: row.middle_name || '',
      last_name: row.last_name || '',
      number: row.number || '',
      email: row.email || '',
      gender: row.gender || 'Male',
      dob: row.dob ? new Date(row.dob).toISOString().slice(0, 10) : '',
      blood_group: row.blood_group || '',
      marital_status: row.marital_status || '',
      peta_jati: row.peta_jati || '',
      father_husband_name: row.father_husband_name || '',
      relation: row.relation || 'Self',
      familyHead: Boolean(row.familyHead),
      parent_member_id: row.parent_member_id || '',
      occupation: row.occupation || '',
      address: row.address || '',
      village: row.village || '',
      country: row.country || '',
      state: row.state || '',
      city: row.city || '',
      pincode: row.pincode || '',
      registration_status: row.registration_status || 'approved',
      status: Number(row.status ?? 1),
      password: '',
      profile_image: null,
      remove_image: false
    })
    setFieldErrors({})
    setIsModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!formData.first_name.trim()) errs.first_name = 'First name is required'
    if (!formData.number.trim()) errs.number = 'Mobile number is required'
    if (Object.keys(errs).length) {
      setFieldErrors(errs)
      return
    }

    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(formData).forEach(([k, v]) => {
        if (k === 'profile_image') {
          if (v instanceof File) fd.append('profile_image', v)
        } else if (k === 'password') {
          if (v && String(v).trim()) fd.append('password', String(v).trim())
        } else if (v !== undefined && v !== null) {
          fd.append(k, String(v))
        }
      })

      if (selectedId) {
        await api.put(MEMBER_ENDPOINTS.UPDATE(selectedId), fd)
        toast.success('Member updated successfully')
      } else {
        await api.post(MEMBER_ENDPOINTS.CREATE, fd)
        toast.success('Member added successfully')
      }
      setIsModalOpen(false)
      fetchMembers(pagination.currentPage, pagination.limit)
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (row) => {
    if (!canEdit) return
    const next = Number(row.status) === 1 ? 0 : 1
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: next } : r)))
    try {
      await api.patch(MEMBER_ENDPOINTS.TOGGLE_STATUS(row.id), { status: next }, { headers: { 'Content-Type': 'application/json' } })
      toast.success(next === 1 ? 'Member activated' : 'Member deactivated')
    } catch (_) {
      fetchMembers(pagination.currentPage, pagination.limit)
    }
  }

  const handleDelete = async (row) => {
    if (!await confirm(`Delete member "${row.full_name}" (${row.member_id})?`)) return
    try {
      await api.delete(MEMBER_ENDPOINTS.DELETE(row.id))
      toast.success('Member deleted')
      fetchMembers(pagination.currentPage, pagination.limit)
    } catch (_) {}
  }

  const handleRegistrationDecision = async (nextStatus) => {
    const member = reviewModal.member
    if (!member) return
    setReviewing(true)
    try {
      const res = await api.patch(
        MEMBER_ENDPOINTS.UPDATE_REG_STATUS(member.id),
        { registration_status: nextStatus, remarks: reviewModal.remarks.trim() },
        { headers: { 'Content-Type': 'application/json' } }
      )
      toast.success(res.data?.message || 'Registration status updated')
      setReviewModal({ isOpen: false, member: null, action: 'view', remarks: '' })
      fetchMembers(pagination.currentPage, pagination.limit)
    } catch (_) {
    } finally {
      setReviewing(false)
    }
  }

  const activeFilterCount = [filters.registration_status, filters.status, filters.gender].filter((v) => v !== '').length

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Members &amp; Registration Approvals</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage community members, verify profiles, and approve or reject new registrations.
          </p>
        </div>
        {canAdd && (
          <Button onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
            Add Member
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {[
          { key: '', label: 'Total Members', val: summary.total, icon: Users, color: 'text-text', bg: 'bg-surface border-border' },
          { key: 'approved', label: 'Approved', val: summary.approved, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-surface border-border' },
          { key: 'pending_review', label: 'Pending / Review', val: summary.pending, icon: Clock, color: 'text-amber-600', bg: 'bg-surface border-border' },
          { key: 'needs_correction', label: 'Needs Correction', val: summary.needs_correction, icon: AlertCircle, color: 'text-orange-600', bg: 'bg-surface border-border' },
          { key: 'rejected', label: 'Rejected', val: summary.rejected, icon: XCircle, color: 'text-rose-600', bg: 'bg-surface border-border' }
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => {
              setActiveTab('all')
              setFilters((p) => ({ ...p, registration_status: card.key }))
            }}
            className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
              filters.registration_status === card.key && activeTab === 'all'
                ? 'bg-primary/5 border-primary/40 shadow-sm'
                : `${card.bg} hover:border-primary/30`
            }`}
          >
            <p className={`text-[11px] font-semibold uppercase tracking-wide flex items-center gap-1.5 ${card.color}`}>
              <card.icon className="w-3.5 h-3.5" />
              <span>{card.label}</span>
            </p>
            <p className="text-2xl font-bold text-text mt-1">{card.val ?? 0}</p>
          </button>
        ))}
      </div>

      {/* Tabs + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 border-b border-border lg:border-b-0">
          {[
            { key: 'all', label: 'All Members' },
            { key: 'approvals', label: `Registration Approvals (${summary.pending || 0})` }
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setActiveTab(t.key)
                setFilters((p) => ({ ...p, registration_status: t.key === 'approvals' ? 'pending_review' : '' }))
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                activeTab === t.key
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, mobile, city..."
          />
          <FilterPopover
            isOpen={showFilters}
            onToggle={() => {
              setDraftFilters(filters)
              setShowFilters((p) => !p)
            }}
            onClose={() => setShowFilters(false)}
            activeCount={activeFilterCount}
            onClear={() => {
              const cleared = { registration_status: '', status: '', gender: '' }
              setDraftFilters(cleared)
              setFilters(cleared)
              setShowFilters(false)
            }}
            onApply={() => {
              setFilters(draftFilters)
              setShowFilters(false)
            }}
          >
            <div className="space-y-3">
              <Select
                label="Registration Status"
                value={draftFilters.registration_status}
                onChange={(val) => setDraftFilters((p) => ({ ...p, registration_status: val }))}
                searchable={false}
                options={[
                  { value: '', label: 'All' },
                  { value: 'pending_review', label: 'Pending Review' },
                  { value: 'in_progress', label: 'In Progress' },
                  { value: 'approved', label: 'Approved' },
                  { value: 'needs_correction', label: 'Needs Correction' },
                  { value: 'rejected', label: 'Rejected' }
                ]}
              />
              <Select
                label="Account Status"
                value={draftFilters.status}
                onChange={(val) => setDraftFilters((p) => ({ ...p, status: val }))}
                searchable={false}
                options={[
                  { value: '', label: 'All' },
                  { value: '1', label: 'Active' },
                  { value: '0', label: 'Inactive' }
                ]}
              />
              <Select
                label="Gender"
                value={draftFilters.gender}
                onChange={(val) => setDraftFilters((p) => ({ ...p, gender: val }))}
                searchable={false}
                options={[
                  { value: '', label: 'All' },
                  { value: 'Male', label: 'Male' },
                  { value: 'Female', label: 'Female' },
                  { value: 'Other', label: 'Other' }
                ]}
              />
            </div>
          </FilterPopover>
        </div>
      </div>

      <Table
        columns={[
          {
            header: 'Member',
            key: 'member',
            render: (row) => {
              const isTree = activeTab === 'all'
              const depth = isTree ? (row._depth || 0) : 0
              return (
                <div className="flex items-center gap-2.5 min-w-[240px]">
                  {isTree && depth > 0 && (
                    <div className="flex items-center h-9 shrink-0" aria-hidden="true">
                      {(row._branchGuides || []).map((drawLine, idx) => (
                        <span key={idx} className="relative inline-block w-5 h-full">
                          {drawLine && <span className="absolute left-2 top-0 bottom-0 w-px bg-slate-300" />}
                        </span>
                      ))}
                      <span className="relative inline-block w-5 h-full">
                        <span className={`absolute left-2 top-0 ${row._isLastChild ? 'h-1/2' : 'bottom-0'} w-px bg-slate-300`} />
                        <span className="absolute left-2 top-1/2 w-3 h-px bg-slate-300" />
                      </span>
                    </div>
                  )}
                  {isTree && (
                    row._hasChildren ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleExpandHead(row._treeKey)
                        }}
                        className="w-6 h-6 rounded-lg border border-border bg-card hover:bg-primary/10 hover:border-primary/40 hover:text-primary flex items-center justify-center text-text-secondary transition-colors cursor-pointer shrink-0"
                        title={row._isExpanded ? 'Collapse family members' : 'Expand family members'}
                      >
                        {row._isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </button>
                    ) : (
                      depth === 0 && <span className="w-6 h-6 inline-block shrink-0" />
                    )
                  )}
                  {row.profile_image ? (
                    <img
                      src={assetUrl(row.profile_image)}
                      alt={row.full_name}
                      className={`${depth === 0 ? 'w-10 h-10' : 'w-8 h-8'} rounded-full object-cover border border-border shrink-0`}
                    />
                  ) : (
                    <div className={`${depth === 0 ? 'w-10 h-10 text-xs bg-primary/10 text-primary border-primary/20' : 'w-8 h-8 text-[11px] bg-slate-100 text-slate-600 border-slate-200'} rounded-full font-bold flex items-center justify-center border shrink-0`}>
                      {(row.full_name || 'M').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className={`${depth === 0 ? 'font-semibold text-text' : 'font-semibold text-text/90 text-[13px]'} truncate`}>
                        {row.full_name}
                      </p>
                      {isTree && row._hasChildren && depth === 0 && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 border border-sky-500/20 text-[10px] font-bold whitespace-nowrap">
                          Head • {row._totalDescendants} Member{row._totalDescendants > 1 ? 's' : ''}
                        </span>
                      )}
                      {isTree && depth > 0 && row.relation && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 text-[10px] font-bold whitespace-nowrap">
                          {row.relation}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-primary font-bold">ID: {row.member_id || '-'}</p>
                  </div>
                </div>
              )
            }
          },
          {
            header: 'Contact',
            key: 'number',
            render: (row) => (
              <div className="text-xs">
                <p className="font-semibold text-text">{row.number || '-'}</p>
                <p className="text-text-secondary truncate max-w-[180px]">{row.email || '-'}</p>
              </div>
            )
          },
          {
            header: 'Location',
            key: 'city',
            render: (row) => (
              <div className="text-xs">
                <p className="text-text font-medium">{row.city || '-'}</p>
                <p className="text-text-secondary">{row.village || row.state || ''}</p>
              </div>
            )
          },
          {
            header: 'Approval',
            key: 'registration_status',
            render: (row) => (
              <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${REG_BADGES[row.registration_status] || REG_BADGES.in_progress}`}>
                {REG_LABELS[row.registration_status] || row.registration_status}
              </span>
            )
          },
          {
            header: 'Active',
            key: 'status',
            render: (row) => (
              <Switch
                checked={Number(row.status) === 1}
                onChange={() => handleToggleStatus(row)}
                disabled={!canEdit}
                showText={false}
              />
            )
          },
          {
            header: 'Actions',
            key: 'actions',
            align: 'left',
            render: (row) => (
              <div className="flex items-center gap-1.5">
                {canEdit && row.registration_status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => setReviewModal({ isOpen: true, member: row, action: 'approved', remarks: '' })}
                    className="p-2 text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-xl transition-all cursor-pointer"
                    title="Approve Registration"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReviewModal({ isOpen: true, member: row, action: 'view', remarks: row.rejection_reason || row.correction_remarks || '' })}
                  className="p-2 text-sky-600 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 rounded-xl transition-all cursor-pointer"
                  title="Review / View Details"
                >
                  <Eye className="w-4 h-4" />
                </button>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                    title="Edit Member"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(row)}
                    className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all cursor-pointer"
                    title="Delete Member"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )
          }
        ]}
        data={displayRows}
        keyField="id"
        loading={loading}
        rowClassName={(row) =>
          activeTab === 'all'
            ? row._depth > 0
              ? 'bg-slate-50/70 hover:bg-slate-100/80'
              : row._hasChildren && row._isExpanded
                ? 'bg-primary/[0.03] hover:bg-primary/[0.06]'
                : ''
            : ''
        }
        pagination={
          activeTab === 'all'
            ? {
                currentPage: safeTreePage,
                totalPages: treeTotalPages,
                total: memberTree.totalRoots,
                limit: treeLimit,
                loading,
                onPageChange: (next) => {
                  setTreePage((prev) => (typeof next === 'function' ? next(prev) : next))
                },
                onLimitChange: (newLimit) => {
                  setTreeLimit(newLimit)
                  setTreePage(1)
                }
              }
            : {
                currentPage: pagination.currentPage,
                totalPages: pagination.totalPages,
                total: pagination.total,
                limit: pagination.limit,
                loading,
                onPageChange: (next) => {
                  const target = typeof next === 'function' ? next(pagination.currentPage) : next
                  fetchMembers(target, pagination.limit)
                },
                onLimitChange: (newLimit) => fetchMembers(1, newLimit)
              }
        }
        emptyState={{
          icon: UserCheck,
          title: activeTab === 'approvals' ? 'No Pending Registrations' : 'No Members Found',
          description: activeTab === 'approvals'
            ? 'All member registration requests have been reviewed.'
            : 'Add your first community member or adjust search filters.',
          actionLabel: canAdd ? 'Add Member' : undefined,
          onAction: canAdd ? openCreate : undefined
        }}
      />

      {/* Add / Edit Member Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedId ? 'Edit Member' : 'Add Member'}
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="First Name"
              required
              value={formData.first_name}
              onChange={(e) => setFormData((p) => ({ ...p, first_name: e.target.value }))}
              error={fieldErrors.first_name}
            />
            <Input
              label="Middle Name"
              value={formData.middle_name}
              onChange={(e) => setFormData((p) => ({ ...p, middle_name: e.target.value }))}
            />
            <Input
              label="Last Name"
              value={formData.last_name}
              onChange={(e) => setFormData((p) => ({ ...p, last_name: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Mobile Number"
              required
              type="tel"
              value={formData.number}
              onChange={(e) => setFormData((p) => ({ ...p, number: e.target.value }))}
              error={fieldErrors.number}
            />
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
            />
            <Input
              label={selectedId ? 'New Password (optional)' : 'Password (optional)'}
              type="password"
              placeholder={selectedId ? 'Leave blank to keep' : 'Default: 12345'}
              value={formData.password}
              onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Select
              label="Gender"
              value={formData.gender}
              onChange={(val) => setFormData((p) => ({ ...p, gender: val }))}
              searchable={false}
              options={[
                { value: 'Male', label: 'Male' },
                { value: 'Female', label: 'Female' },
                { value: 'Other', label: 'Other' }
              ]}
            />
            <Input
              label="Date of Birth"
              type="date"
              value={formData.dob}
              onChange={(e) => setFormData((p) => ({ ...p, dob: e.target.value }))}
            />
            <Select
              label="Blood Group"
              value={formData.blood_group}
              onChange={(val) => setFormData((p) => ({ ...p, blood_group: val }))}
              searchable={false}
              options={[
                { value: '', label: 'Select' },
                ...['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => ({ value: b, label: b }))
              ]}
            />
            <Select
              label="Marital Status"
              value={formData.marital_status}
              onChange={(val) => setFormData((p) => ({ ...p, marital_status: val }))}
              searchable={false}
              options={[
                { value: 'Unmarried', label: 'Unmarried' },
                { value: 'Married', label: 'Married' },
                { value: 'Divorced', label: 'Divorced' },
                { value: 'Widowed', label: 'Widowed' }
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Relation"
              value={formData.relation}
              placeholder="Self / Spouse / Son"
              onChange={(e) => setFormData((p) => ({ ...p, relation: e.target.value }))}
            />
            <Input
              label="Parent / Head Member ID"
              placeholder="Leave blank if head"
              value={formData.parent_member_id}
              onChange={(e) => setFormData((p) => ({ ...p, parent_member_id: e.target.value, familyHead: !e.target.value.trim() }))}
            />
            <Input
              label="Occupation"
              value={formData.occupation}
              onChange={(e) => setFormData((p) => ({ ...p, occupation: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Country"
              placeholder="Select Country"
              value={formData.country}
              onChange={(val) => setFormData((p) => ({ ...p, country: val, state: '', city: '' }))}
              options={countryOptions}
            />
            <Select
              label="State"
              placeholder="Select State"
              value={formData.state}
              onChange={(val) => setFormData((p) => ({ ...p, state: val, city: '' }))}
              options={getStateOptions(formData.country)}
            />
            <Select
              label="City"
              placeholder="Select City"
              value={formData.city}
              onChange={(val) => setFormData((p) => ({ ...p, city: val }))}
              options={getCityOptions(formData.state, formData.country)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Village"
              value={formData.village}
              onChange={(e) => setFormData((p) => ({ ...p, village: e.target.value }))}
            />
            <Input
              label="Pincode"
              maxLength={6}
              value={formData.pincode}
              onChange={(e) => setFormData((p) => ({ ...p, pincode: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <div className="sm:col-span-2 space-y-3">
              <Input
                type="textarea"
                rows={3}
                label="Address"
                value={formData.address}
                onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
              />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Registration Status"
                  value={formData.registration_status}
                  onChange={(val) => setFormData((p) => ({ ...p, registration_status: val }))}
                  searchable={false}
                  options={[
                    { value: 'approved', label: 'Approved' },
                    { value: 'pending_review', label: 'Pending Review' },
                    { value: 'in_progress', label: 'In Progress' },
                    { value: 'needs_correction', label: 'Needs Correction' },
                    { value: 'rejected', label: 'Rejected' }
                  ]}
                />
                <Switch
                  label="Account Status"
                  checked={Number(formData.status) === 1}
                  onChange={(val) => setFormData((p) => ({ ...p, status: val ? 1 : 0 }))}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-secondary mb-1.5">Photo</label>
              <FileDropzone
                accept="image/*"
                onFilesSelected={(files) => setFormData((p) => ({ ...p, profile_image: files[0] || null, remove_image: false }))}
                label="Upload Photo"
                previews={[
                  ...(existingImage && !formData.remove_image
                    ? [{ url: assetUrl(existingImage), onRemove: () => setFormData((p) => ({ ...p, remove_image: true })) }]
                    : []),
                  ...(formData.profile_image instanceof File
                    ? [{ url: URL.createObjectURL(formData.profile_image), onRemove: () => setFormData((p) => ({ ...p, profile_image: null })) }]
                    : [])
                ]}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setIsModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving}>
              {selectedId ? 'Update Member' : 'Add Member'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Registration Review Modal */}
      <Modal
        isOpen={reviewModal.isOpen}
        onClose={() => setReviewModal({ isOpen: false, member: null, action: 'view', remarks: '' })}
        title="Member Details & Registration Review"
        maxWidth="max-w-lg"
      >
        {reviewModal.member && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-border bg-surface-secondary/40 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-primary">ID: {reviewModal.member.member_id}</span>
                <span className={`px-2.5 py-0.5 rounded-full font-semibold border ${REG_BADGES[reviewModal.member.registration_status] || REG_BADGES.in_progress}`}>
                  {REG_LABELS[reviewModal.member.registration_status] || reviewModal.member.registration_status}
                </span>
              </div>
              <p className="text-base font-bold text-text">{reviewModal.member.full_name}</p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-text-secondary">
                <p><strong className="text-text">Mobile:</strong> {reviewModal.member.number || '-'}</p>
                <p><strong className="text-text">Email:</strong> {reviewModal.member.email || '-'}</p>
                <p><strong className="text-text">Gender:</strong> {reviewModal.member.gender || '-'}</p>
                <p><strong className="text-text">Blood Group:</strong> {reviewModal.member.blood_group || '-'}</p>
                <p><strong className="text-text">City:</strong> {reviewModal.member.city || '-'}</p>
                <p><strong className="text-text">Village:</strong> {reviewModal.member.village || '-'}</p>
                <p><strong className="text-text">Occupation:</strong> {reviewModal.member.occupation || '-'}</p>
                <p><strong className="text-text">Joined:</strong> {formatDate(reviewModal.member.createdAt)}</p>
              </div>
            </div>

            {canEdit && (
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                  Admin Remarks / Rejection Reason
                </label>
                <textarea
                  rows={2}
                  value={reviewModal.remarks}
                  onChange={(e) => setReviewModal((p) => ({ ...p, remarks: e.target.value }))}
                  placeholder="Optional remarks for rejection or correction..."
                  className="w-full rounded-xl border border-border bg-input-bg px-3 py-2 text-sm text-text outline-none focus:border-primary resize-none"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
              <Button variant="secondary" onClick={() => setReviewModal({ isOpen: false, member: null, action: 'view', remarks: '' })}>
                Close
              </Button>
              {canEdit && (
                <>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleRegistrationDecision('needs_correction')}
                    className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Needs Correction
                  </button>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleRegistrationDecision('rejected')}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleRegistrationDecision('approved')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Approve Member
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
