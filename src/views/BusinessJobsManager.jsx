'use client'

import React, { useCallback, useContext, useEffect, useState } from 'react'
import { Building2, Briefcase, Plus, Edit2, Trash2, CheckCircle2, XCircle, ExternalLink } from 'lucide-react'
import api, { assetUrl, formatDate } from '../lib/api'
import { BUSINESS_ENDPOINTS, JOB_ENDPOINTS } from '../utils/endpoints'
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
import Switch from '../components/common/Switch'
import FileDropzone from '../components/common/FileDropzone'
import useDebounce from '../hooks/useDebounce'
import useLocationMaster from '../hooks/useLocationMaster'

const APPROVAL_BADGES = {
  approved: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  pending: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  rejected: 'bg-rose-500/10 text-rose-600 border-rose-500/20'
}

const BUSINESS_CATEGORIES = [
  'IT & Software', 'Textiles', 'Healthcare', 'Education', 'Real Estate',
  'Retail', 'Manufacturing', 'Finance', 'Food & Hospitality', 'Services', 'Other'
]

const JOB_TYPES = ['Full Time', 'Part Time', 'Contract', 'Internship', 'Freelance', 'Remote']

const emptyBiz = {
  business_name: '',
  owner_name: '',
  category: 'Services',
  phone: '',
  email: '',
  website: '',
  address: '',
  country: '',
  state: '',
  city: '',
  description: '',
  approval_status: 'approved',
  status: 1,
  logo: null,
  remove_logo: false
}

const emptyJob = {
  title: '',
  company_name: '',
  posted_by_name: '',
  job_type: 'Full Time',
  category: 'General',
  experience: '',
  salary_range: '',
  qualification: '',
  location: '',
  skills: '',
  contact_email: '',
  contact_phone: '',
  apply_link: '',
  last_date: '',
  description: '',
  approval_status: 'approved',
  status: 1
}

export default function BusinessJobsManager() {
  const { user } = useContext(AuthContext)
  const canAdd = hasPermission(user, 'business-jobs.add')
  const canEdit = hasPermission(user, 'business-jobs.edit')
  const canDelete = hasPermission(user, 'business-jobs.delete')
  const { countryOptions, cityOptions, getStateOptions, getCityOptions } = useLocationMaster()

  const [activeTab, setActiveTab] = useState('businesses') // 'businesses' | 'jobs'
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [approvalFilter, setApprovalFilter] = useState('')

  // Business state
  const [businesses, setBusinesses] = useState([])
  const [bizSummary, setBizSummary] = useState({ total: 0, approved: 0, pending: 0, rejected: 0 })
  const [bizLoading, setBizLoading] = useState(false)
  const [bizModal, setBizModal] = useState(false)
  const [bizId, setBizId] = useState('')
  const [existingLogo, setExistingLogo] = useState('')
  const [bizForm, setBizForm] = useState(emptyBiz)

  // Job state
  const [jobs, setJobs] = useState([])
  const [jobSummary, setJobSummary] = useState({ total: 0, approved: 0, pending: 0, rejected: 0 })
  const [jobLoading, setJobLoading] = useState(false)
  const [jobModal, setJobModal] = useState(false)
  const [jobId, setJobId] = useState('')
  const [jobForm, setJobForm] = useState(emptyJob)

  const [saving, setSaving] = useState(false)

  const fetchBusinesses = useCallback(async () => {
    try {
      setBizLoading(true)
      const res = await api.get(BUSINESS_ENDPOINTS.GET_LIST, {
        params: { search: debouncedSearch || undefined, approval_status: approvalFilter || undefined, limit: 100 }
      })
      const payload = res.data?.data || {}
      setBusinesses(Array.isArray(payload.items) ? payload.items : [])
      if (payload.summary) setBizSummary(payload.summary)
    } catch (_) {
      setBusinesses([])
    } finally {
      setBizLoading(false)
    }
  }, [debouncedSearch, approvalFilter])

  const fetchJobs = useCallback(async () => {
    try {
      setJobLoading(true)
      const res = await api.get(JOB_ENDPOINTS.GET_LIST, {
        params: { search: debouncedSearch || undefined, approval_status: approvalFilter || undefined, limit: 100 }
      })
      const payload = res.data?.data || {}
      setJobs(Array.isArray(payload.items) ? payload.items : [])
      if (payload.summary) setJobSummary(payload.summary)
    } catch (_) {
      setJobs([])
    } finally {
      setJobLoading(false)
    }
  }, [debouncedSearch, approvalFilter])

  useEffect(() => {
    if (activeTab === 'businesses') fetchBusinesses()
    else fetchJobs()
  }, [activeTab, fetchBusinesses, fetchJobs])

  const handleSaveBiz = async (e) => {
    e.preventDefault()
    if (!bizForm.business_name.trim() || !bizForm.owner_name.trim()) {
      toast.error('Business name and owner name are required')
      return
    }
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(bizForm).forEach(([k, v]) => {
        if (k === 'logo') {
          if (v instanceof File) fd.append('logo', v)
        } else if (v !== undefined && v !== null) {
          fd.append(k, String(v))
        }
      })
      if (bizId) {
        await api.put(BUSINESS_ENDPOINTS.UPDATE(bizId), fd)
        toast.success('Business updated')
      } else {
        await api.post(BUSINESS_ENDPOINTS.CREATE, fd)
        toast.success('Business added')
      }
      setBizModal(false)
      fetchBusinesses()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleSaveJob = async (e) => {
    e.preventDefault()
    if (!jobForm.title.trim() || !jobForm.company_name.trim()) {
      toast.error('Job title and company name are required')
      return
    }
    setSaving(true)
    try {
      if (jobId) {
        await api.put(JOB_ENDPOINTS.UPDATE(jobId), jobForm, { headers: { 'Content-Type': 'application/json' } })
        toast.success('Job updated')
      } else {
        await api.post(JOB_ENDPOINTS.CREATE, jobForm, { headers: { 'Content-Type': 'application/json' } })
        toast.success('Job added')
      }
      setJobModal(false)
      fetchJobs()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (type, row) => {
    if (!canEdit) return
    const nextStatus = Number(row.status) === 1 ? 0 : 1
    const endpoint = type === 'business' ? BUSINESS_ENDPOINTS.UPDATE(row.id) : JOB_ENDPOINTS.UPDATE(row.id)
    if (type === 'business') {
      setBusinesses((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: nextStatus } : r)))
    } else {
      setJobs((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: nextStatus } : r)))
    }
    try {
      await api.put(endpoint, { status: nextStatus }, { headers: { 'Content-Type': 'application/json' } })
      toast.success(nextStatus === 1 ? 'Status set to Active' : 'Status set to Inactive')
    } catch (_) {
      if (type === 'business') fetchBusinesses()
      else fetchJobs()
    }
  }

  const handleApproval = async (type, row, nextStatus) => {
    const endpoint = type === 'business' ? BUSINESS_ENDPOINTS.APPROVAL(row.id) : JOB_ENDPOINTS.APPROVAL(row.id)
    try {
      await api.patch(endpoint, { approval_status: nextStatus }, { headers: { 'Content-Type': 'application/json' } })
      toast.success(`${type === 'business' ? 'Business' : 'Job'} ${nextStatus}`)
      if (type === 'business') fetchBusinesses()
      else fetchJobs()
    } catch (_) {}
  }

  const handleDelete = async (type, row) => {
    const label = type === 'business' ? row.business_name : row.title
    if (!await confirm(`Delete "${label}"?`)) return
    const endpoint = type === 'business' ? BUSINESS_ENDPOINTS.DELETE(row.id) : JOB_ENDPOINTS.DELETE(row.id)
    try {
      await api.delete(endpoint)
      toast.success('Deleted successfully')
      if (type === 'business') fetchBusinesses()
      else fetchJobs()
    } catch (_) {}
  }

  const summary = activeTab === 'businesses' ? bizSummary : jobSummary

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Business &amp; Job Listings</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage community business directory listings and job opportunities with approval workflow.
          </p>
        </div>
        {canAdd && (
          <Button
            onClick={() => {
              if (activeTab === 'businesses') {
                setBizId(''); setExistingLogo(''); setBizForm(emptyBiz); setBizModal(true)
              } else {
                setJobId(''); setJobForm(emptyJob); setJobModal(true)
              }
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            {activeTab === 'businesses' ? 'Add Business' : 'Add Job'}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => { setActiveTab('businesses'); setSearch(''); setApprovalFilter('') }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            activeTab === 'businesses' ? 'bg-primary text-white border-primary shadow-sm' : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Businesses ({bizSummary.total})</span>
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('jobs'); setSearch(''); setApprovalFilter('') }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            activeTab === 'jobs' ? 'bg-primary text-white border-primary shadow-sm' : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Job Listings ({jobSummary.total})</span>
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total', val: summary.total, filter: '', color: 'text-text-secondary' },
          { label: 'Approved', val: summary.approved, filter: 'approved', color: 'text-emerald-600' },
          { label: 'Pending', val: summary.pending, filter: 'pending', color: 'text-amber-600' },
          { label: 'Rejected', val: summary.rejected, filter: 'rejected', color: 'text-rose-600' }
        ].map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setApprovalFilter(c.filter)}
            className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
              approvalFilter === c.filter ? 'bg-primary/5 border-primary/40' : 'bg-surface border-border hover:border-primary/30'
            }`}
          >
            <p className={`text-xs font-semibold uppercase ${c.color}`}>{c.label}</p>
            <p className="text-2xl font-bold text-text mt-1">{c.val ?? 0}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={activeTab === 'businesses' ? 'Search business, owner, city...' : 'Search job title, company, location...'}
        />
        <Select
          value={approvalFilter}
          onChange={setApprovalFilter}
          searchable={false}
          className="w-40"
          options={[
            { value: '', label: 'All Status' },
            { value: 'pending', label: 'Pending' },
            { value: 'approved', label: 'Approved' },
            { value: 'rejected', label: 'Rejected' }
          ]}
        />
      </div>

      {activeTab === 'businesses' ? (
        <Table
          columns={[
            {
              header: 'Business',
              key: 'business_name',
              render: (row) => (
                <div className="flex items-center gap-3 min-w-[200px]">
                  {row.logo ? (
                    <img src={assetUrl(row.logo)} alt={row.business_name} className="w-10 h-10 rounded-xl object-cover border border-border shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-text">{row.business_name}</p>
                    <p className="text-[11px] text-primary font-bold">{row.business_code} • {row.category}</p>
                  </div>
                </div>
              )
            },
            {
              header: 'Owner & Contact',
              key: 'owner_name',
              render: (row) => (
                <div className="text-xs">
                  <p className="font-semibold text-text">{row.owner_name}</p>
                  <p className="text-text-secondary">{row.phone || row.email || '-'}</p>
                </div>
              )
            },
            {
              header: 'Location',
              key: 'city',
              render: (row) => <span className="text-xs text-text">{[row.city, row.state].filter(Boolean).join(', ') || '-'}</span>
            },
            {
              header: 'Website',
              key: 'website',
              render: (row) => {
                const raw = String(row.website || '').trim()
                if (!raw) return <span className="text-xs text-text-secondary">-</span>
                const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
                const display = raw.replace(/^https?:\/\//i, '').replace(/\/$/, '')
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline max-w-[180px]"
                    title={href}
                  >
                    <span className="truncate">{display}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )
              }
            },
            {
              header: 'Status',
              key: 'status',
              render: (row) => (
                <Switch
                  checked={Number(row.status) === 1}
                  onChange={() => handleToggleStatus('business', row)}
                  disabled={!canEdit}
                  activeLabel="Active"
                  inactiveLabel="Inactive"
                />
              )
            },
            {
              header: 'Actions',
              key: 'actions',
              render: (row) => (
                <div className="flex items-center gap-1.5">
                  {canEdit && row.approval_status !== 'approved' && (
                    <button type="button" onClick={() => handleApproval('business', row, 'approved')} className="p-2 text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-xl cursor-pointer" title="Approve">
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  {canEdit && row.approval_status === 'pending' && (
                    <button type="button" onClick={() => handleApproval('business', row, 'rejected')} className="p-2 text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl cursor-pointer" title="Reject">
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setBizId(row.id); setExistingLogo(row.logo || '')
                        setBizForm({ ...emptyBiz, ...row, logo: null, remove_logo: false })
                        setBizModal(true)
                      }}
                      className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl cursor-pointer"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={() => handleDelete('business', row)} className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl cursor-pointer" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )
            }
          ]}
          data={businesses}
          keyField="id"
          loading={bizLoading}
          emptyState={{
            icon: Building2,
            title: 'No Businesses Listed',
            description: 'Add community businesses to build the directory.',
            actionLabel: canAdd ? 'Add Business' : undefined,
            onAction: canAdd ? () => { setBizId(''); setExistingLogo(''); setBizForm(emptyBiz); setBizModal(true) } : undefined
          }}
        />
      ) : (
        <Table
          columns={[
            {
              header: 'Job Opening',
              key: 'title',
              render: (row) => (
                <div className="min-w-[200px]">
                  <p className="font-semibold text-text">{row.title}</p>
                  <p className="text-[11px] text-primary font-bold">{row.job_code} • {row.company_name}</p>
                </div>
              )
            },
            {
              header: 'Type',
              key: 'job_type',
              className: 'whitespace-nowrap',
              render: (row) => (
                <span className="inline-flex px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  {row.job_type || '-'}
                </span>
              )
            },
            {
              header: 'Location',
              key: 'location',
              className: 'whitespace-nowrap',
              render: (row) => <span className="text-xs text-text-secondary">{row.location || '-'}</span>
            },
            {
              header: 'Apply Link',
              key: 'apply_link',
              render: (row) => {
                const raw = String(row.apply_link || '').trim()
                if (!raw) return <span className="text-xs text-text-secondary">-</span>
                const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
                const display = raw.replace(/^https?:\/\//i, '').replace(/\/$/, '')
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline max-w-[180px]"
                    title={href}
                  >
                    <span className="truncate">{display}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )
              }
            },
            {
              header: 'Experience',
              key: 'experience',
              className: 'whitespace-nowrap',
              render: (row) => <span className="text-xs font-medium text-text">{row.experience || '-'}</span>
            },
            {
              header: 'Salary',
              key: 'salary_range',
              className: 'whitespace-nowrap',
              render: (row) => <span className="text-xs font-medium text-text">{row.salary_range || '-'}</span>
            },
            {
              header: 'Deadline',
              key: 'last_date',
              render: (row) => <span className="text-xs text-text-secondary">{row.last_date ? formatDate(row.last_date) : '-'}</span>
            },
            {
              header: 'Status',
              key: 'status',
              render: (row) => (
                <Switch
                  checked={Number(row.status) === 1}
                  onChange={() => handleToggleStatus('job', row)}
                  disabled={!canEdit}
                  activeLabel="Active"
                  inactiveLabel="Inactive"
                />
              )
            },
            {
              header: 'Actions',
              key: 'actions',
              render: (row) => (
                <div className="flex items-center gap-1.5">
                  {canEdit && row.approval_status !== 'approved' && (
                    <button type="button" onClick={() => handleApproval('job', row, 'approved')} className="p-2 text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-xl cursor-pointer" title="Approve">
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  {canEdit && row.approval_status === 'pending' && (
                    <button type="button" onClick={() => handleApproval('job', row, 'rejected')} className="p-2 text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl cursor-pointer" title="Reject">
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setJobId(row.id)
                        setJobForm({
                          ...emptyJob,
                          ...row,
                          last_date: row.last_date ? new Date(row.last_date).toISOString().slice(0, 10) : ''
                        })
                        setJobModal(true)
                      }}
                      className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl cursor-pointer"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={() => handleDelete('job', row)} className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl cursor-pointer" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )
            }
          ]}
          data={jobs}
          keyField="id"
          loading={jobLoading}
          emptyState={{
            icon: Briefcase,
            title: 'No Job Listings Found',
            description: 'Post job opportunities for community members.',
            actionLabel: canAdd ? 'Add Job' : undefined,
            onAction: canAdd ? () => { setJobId(''); setJobForm(emptyJob); setJobModal(true) } : undefined
          }}
        />
      )}

      {/* Business Modal */}
      <Modal isOpen={bizModal} onClose={() => setBizModal(false)} title={bizId ? 'Edit Business Listing' : 'Add Business Listing'} maxWidth="max-w-3xl">
        <form onSubmit={handleSaveBiz} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Business Name" required value={bizForm.business_name} onChange={(e) => setBizForm((p) => ({ ...p, business_name: e.target.value }))} />
            <Input label="Owner Name" required value={bizForm.owner_name} onChange={(e) => setBizForm((p) => ({ ...p, owner_name: e.target.value }))} />
            <Select label="Category" value={bizForm.category} onChange={(v) => setBizForm((p) => ({ ...p, category: v }))} options={BUSINESS_CATEGORIES.map((c) => ({ value: c, label: c }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Phone" type="tel" value={bizForm.phone} onChange={(e) => setBizForm((p) => ({ ...p, phone: e.target.value }))} />
            <Input label="Email" type="email" value={bizForm.email} onChange={(e) => setBizForm((p) => ({ ...p, email: e.target.value }))} />
            <Input label="Website" type="url" placeholder="https://" value={bizForm.website} onChange={(e) => setBizForm((p) => ({ ...p, website: e.target.value }))} />
          </div>
          <Input label="Address" value={bizForm.address} onChange={(e) => setBizForm((p) => ({ ...p, address: e.target.value }))} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Country" placeholder="Select Country" value={bizForm.country} onChange={(v) => setBizForm((p) => ({ ...p, country: v, state: '', city: '' }))} options={countryOptions} />
            <Select label="State" placeholder="Select State" value={bizForm.state} onChange={(v) => setBizForm((p) => ({ ...p, state: v, city: '' }))} options={getStateOptions(bizForm.country)} />
            <Select label="City" placeholder="Select City" value={bizForm.city} onChange={(v) => setBizForm((p) => ({ ...p, city: v }))} options={getCityOptions(bizForm.state, bizForm.country)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <div className="sm:col-span-2 space-y-3">
              <Input type="textarea" rows={3} label="Description" value={bizForm.description} onChange={(e) => setBizForm((p) => ({ ...p, description: e.target.value }))} />
              <Switch label="Listing Status" checked={Number(bizForm.status) === 1} onChange={(v) => setBizForm((p) => ({ ...p, status: v ? 1 : 0 }))} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-secondary mb-1.5">Logo</label>
              <FileDropzone
                accept="image/*"
                onFilesSelected={(files) => setBizForm((p) => ({ ...p, logo: files[0] || null, remove_logo: false }))}
                label="Upload Logo"
                previews={[
                  ...(existingLogo && !bizForm.remove_logo ? [{ url: assetUrl(existingLogo), onRemove: () => setBizForm((p) => ({ ...p, remove_logo: true })) }] : []),
                  ...(bizForm.logo instanceof File ? [{ url: URL.createObjectURL(bizForm.logo), onRemove: () => setBizForm((p) => ({ ...p, logo: null })) }] : [])
                ]}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setBizModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving}>{bizId ? 'Update Business' : 'Save Business'}</Button>
          </div>
        </form>
      </Modal>

      {/* Job Modal */}
      <Modal isOpen={jobModal} onClose={() => setJobModal(false)} title={jobId ? 'Edit Job Listing' : 'Add Job Listing'} maxWidth="max-w-3xl">
        <form onSubmit={handleSaveJob} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Job Title" required value={jobForm.title} onChange={(e) => setJobForm((p) => ({ ...p, title: e.target.value }))} />
            <Input label="Company Name" required value={jobForm.company_name} onChange={(e) => setJobForm((p) => ({ ...p, company_name: e.target.value }))} />
            <Select label="Job Type" searchable={false} value={jobForm.job_type} onChange={(v) => setJobForm((p) => ({ ...p, job_type: v }))} options={JOB_TYPES.map((t) => ({ value: t, label: t }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Select label="Location (City)" placeholder="Select City" value={jobForm.location} onChange={(v) => setJobForm((p) => ({ ...p, location: v }))} options={cityOptions} />
            <Input label="Experience" placeholder="e.g. 2-4 Years" value={jobForm.experience} onChange={(e) => setJobForm((p) => ({ ...p, experience: e.target.value }))} />
            <Input label="Salary Range" placeholder="e.g. ₹25k - ₹40k" value={jobForm.salary_range} onChange={(e) => setJobForm((p) => ({ ...p, salary_range: e.target.value }))} />
            <Input label="Application Deadline" type="date" value={jobForm.last_date} onChange={(e) => setJobForm((p) => ({ ...p, last_date: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Contact Phone" type="tel" value={jobForm.contact_phone} onChange={(e) => setJobForm((p) => ({ ...p, contact_phone: e.target.value }))} />
            <Input label="Contact Email" type="email" value={jobForm.contact_email} onChange={(e) => setJobForm((p) => ({ ...p, contact_email: e.target.value }))} />
            <Input label="Apply Link" type="url" placeholder="https://" value={jobForm.apply_link} onChange={(e) => setJobForm((p) => ({ ...p, apply_link: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Qualification" value={jobForm.qualification} onChange={(e) => setJobForm((p) => ({ ...p, qualification: e.target.value }))} />
            <Input label="Skills" placeholder="e.g. React, Accounting, Sales" value={jobForm.skills} onChange={(e) => setJobForm((p) => ({ ...p, skills: e.target.value }))} />
          </div>
          <Input type="textarea" rows={3} label="Job Description" value={jobForm.description} onChange={(e) => setJobForm((p) => ({ ...p, description: e.target.value }))} />
          <Switch label="Job Active" checked={Number(jobForm.status) === 1} onChange={(v) => setJobForm((p) => ({ ...p, status: v ? 1 : 0 }))} />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setJobModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving}>{jobId ? 'Update Job' : 'Post Job'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
