'use client'

import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Building2, Briefcase, Plus, CheckCircle2, ExternalLink, Upload, User, Edit2, Trash2 } from 'lucide-react'
import api, { assetUrl, formatDate } from '../../lib/api'
import { AuthContext } from '../../context/AuthContext'
import { MEMBER_PORTAL_ENDPOINTS } from '../../utils/endpoints'
import { toast } from '../../lib/toast'
import { confirm } from '../../lib/confirm'
import useLocationMaster from '../../hooks/useLocationMaster'
import Modal from '../../components/Modal'
import Button from '../../components/common/Button'
import SearchInput from '../../components/common/SearchInput'
import Table from '../../components/common/Table'
import Tooltip from '../../components/common/Tooltip'
import ImagePreviewModal from '../../components/common/ImagePreviewModal'

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-border bg-input-bg text-sm text-text placeholder:text-text-secondary/60 outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all'
const inputErrCls = 'w-full px-3.5 py-2.5 rounded-xl border border-red-500 bg-input-bg text-sm text-text placeholder:text-text-secondary/60 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 transition-all'
const labelCls = 'block text-xs font-semibold text-text-secondary mb-1.5'

export default function MemberBusinessCareerTab({ section = 'businesses' }) {
  const { user } = useContext(AuthContext)
  const currentUserId = String(user?.id || user?._id || '')
  const { countryOptions, cityOptions, getStateOptions, getCityOptions } = useLocationMaster()
  const [data, setData] = useState({ businesses: [], jobs: [], banners: [], myApplications: [] })
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [bizScope, setBizScope] = useState('all') // 'all' | 'mine'
  const [bizPage, setBizPage] = useState(1)
  const [bizLimit, setBizLimit] = useState(15)
  const [previewImg, setPreviewImg] = useState({ url: '', title: '' })

  const [bizModal, setBizModal] = useState(false)
  const [editingBizId, setEditingBizId] = useState('')
  const [existingBizLogo, setExistingBizLogo] = useState('')
  const [bizForm, setBizForm] = useState({ business_name: '', category: 'Services', phone: '', website: '', country: '', state: '', city: '', description: '' })
  const [bizErrors, setBizErrors] = useState({})
  const [bizLogo, setBizLogo] = useState(null)
  const [bizSaving, setBizSaving] = useState(false)

  const [jobScope, setJobScope] = useState('all') // 'all' | 'mine'
  const [jobPage, setJobPage] = useState(1)
  const [jobLimit, setJobLimit] = useState(15)
  const [jobModal, setJobModal] = useState(false)
  const [editingJobId, setEditingJobId] = useState('')
  const [jobErrors, setJobErrors] = useState({})
  const [jobSaving, setJobSaving] = useState(false)
  const [jobForm, setJobForm] = useState({ title: '', company_name: '', job_type: 'Full Time', location: '', salary_range: '', experience: '', apply_link: '', last_date: '', description: '' })

  const [applyJob, setApplyJob] = useState(null)
  const [applyForm, setApplyForm] = useState({ resume_url: '', cover_note: '' })

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(MEMBER_PORTAL_ENDPOINTS.BUSINESS_CAREER)
      setData(res.data?.data || { businesses: [], jobs: [], banners: [], myApplications: [] })
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    setBizPage(1)
  }, [search, bizScope])

  useEffect(() => {
    setJobPage(1)
  }, [search, jobScope])

  const appliedIds = new Set((data.myApplications || []).map((a) => String(a.job_id)))

  const openAddBiz = () => {
    setEditingBizId('')
    setExistingBizLogo('')
    setBizForm({ business_name: '', category: 'Services', phone: '', website: '', country: '', state: '', city: '', description: '' })
    setBizErrors({})
    setBizLogo(null)
    setBizModal(true)
  }

  const openEditBiz = (b) => {
    setEditingBizId(b.id || b._id || '')
    setExistingBizLogo(b.logo || '')
    setBizForm({
      business_name: b.business_name || '',
      category: b.category || 'Services',
      phone: b.phone || '',
      website: b.website || '',
      country: b.country || '',
      state: b.state || '',
      city: b.city || '',
      description: b.description || ''
    })
    setBizErrors({})
    setBizLogo(null)
    setBizModal(true)
  }

  const handleDeleteBiz = async (b) => {
    const id = b.id || b._id
    if (!id) return
    if (!await confirm(`Delete "${b.business_name}"?`, { confirmText: 'Delete', cancelText: 'Cancel' })) return
    try {
      await api.delete(MEMBER_PORTAL_ENDPOINTS.BUSINESS_BY_ID(id))
      toast.success('Business deleted successfully!')
      fetchData()
    } catch (_) {}
  }

  const handleAddBiz = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!String(bizForm.business_name || '').trim()) errs.business_name = 'Business name is required'
    const phone = String(bizForm.phone || '').trim()
    if (phone && !/^\d{10}$/.test(phone.replace(/\s+/g, ''))) {
      errs.phone = 'Enter a valid 10-digit phone number'
    }
    if (Object.keys(errs).length > 0) {
      setBizErrors(errs)
      return
    }
    setBizSaving(true)
    try {
      const fd = new FormData()
      Object.entries(bizForm).forEach(([k, v]) => fd.append(k, String(v || '')))
      if (bizLogo) fd.append('logo', bizLogo)
      if (editingBizId) {
        await api.put(MEMBER_PORTAL_ENDPOINTS.BUSINESS_BY_ID(editingBizId), fd)
        toast.success('Business updated successfully!')
      } else {
        await api.post(MEMBER_PORTAL_ENDPOINTS.BUSINESSES, fd)
        toast.success('Business added!')
      }
      setBizModal(false)
      setEditingBizId('')
      setExistingBizLogo('')
      setBizErrors({})
      setBizForm({ business_name: '', category: 'Services', phone: '', website: '', country: '', state: '', city: '', description: '' })
      setBizLogo(null)
      fetchData()
    } catch (_) {
    } finally {
      setBizSaving(false)
    }
  }

  const emptyJobForm = { title: '', company_name: '', job_type: 'Full Time', location: '', salary_range: '', experience: '', apply_link: '', last_date: '', description: '' }

  const openAddJob = () => {
    setEditingJobId('')
    setJobForm(emptyJobForm)
    setJobErrors({})
    setJobModal(true)
  }

  const openEditJob = (j) => {
    setEditingJobId(j.id || j._id || '')
    setJobForm({
      title: j.title || '',
      company_name: j.company_name || '',
      job_type: j.job_type || 'Full Time',
      location: j.location || '',
      salary_range: j.salary_range || '',
      experience: j.experience || '',
      apply_link: j.apply_link || '',
      last_date: j.last_date ? new Date(j.last_date).toISOString().slice(0, 10) : '',
      description: j.description || ''
    })
    setJobErrors({})
    setJobModal(true)
  }

  const handleDeleteJob = async (j) => {
    const id = j.id || j._id
    if (!id) return
    if (!await confirm(`Delete "${j.title}"?`, { confirmText: 'Delete', cancelText: 'Cancel' })) return
    try {
      await api.delete(MEMBER_PORTAL_ENDPOINTS.JOB_BY_ID(id))
      toast.success('Job deleted successfully!')
      fetchData()
    } catch (_) {}
  }

  const handleAddJob = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!String(jobForm.title || '').trim()) errs.title = 'Job title is required'
    if (!String(jobForm.company_name || '').trim()) errs.company_name = 'Company name is required'
    if (Object.keys(errs).length > 0) {
      setJobErrors(errs)
      return
    }
    setJobSaving(true)
    try {
      if (editingJobId) {
        await api.put(MEMBER_PORTAL_ENDPOINTS.JOB_BY_ID(editingJobId), jobForm, { headers: { 'Content-Type': 'application/json' } })
        toast.success('Job updated successfully!')
      } else {
        await api.post(MEMBER_PORTAL_ENDPOINTS.JOBS, jobForm, { headers: { 'Content-Type': 'application/json' } })
        toast.success('Job posted!')
      }
      setJobModal(false)
      setEditingJobId('')
      setJobErrors({})
      setJobForm(emptyJobForm)
      fetchData()
    } catch (_) {
    } finally {
      setJobSaving(false)
    }
  }

  const handleApply = async (e) => {
    e.preventDefault()
    if (!applyJob) return
    try {
      await api.post(MEMBER_PORTAL_ENDPOINTS.JOB_APPLY(applyJob.id), applyForm, { headers: { 'Content-Type': 'application/json' } })
      toast.success('Application submitted!')
      setApplyJob(null)
      setApplyForm({ resume_url: '', cover_note: '' })
      fetchData()
    } catch (_) {}
  }

  const norm = search.trim().toLowerCase()
  const isMyBusiness = useCallback(
    (b) => Boolean(b.is_mine) || (Boolean(currentUserId) && String(b.owner_id || '') === currentUserId),
    [currentUserId]
  )
  const allMatchedBusinesses = useMemo(
    () => (data.businesses || []).filter((b) => !norm || `${b.business_name} ${b.category} ${b.city} ${b.state} ${b.owner_name} ${b.phone} ${b.email} ${b.website}`.toLowerCase().includes(norm)),
    [data.businesses, norm]
  )
  const myBusinesses = useMemo(() => allMatchedBusinesses.filter(isMyBusiness), [allMatchedBusinesses, isMyBusiness])
  const businesses = bizScope === 'mine' ? myBusinesses : allMatchedBusinesses
  const bizTotalPages = Math.max(1, Math.ceil(businesses.length / bizLimit))
  const safeBizPage = Math.min(bizPage, bizTotalPages)
  const paginatedBusinesses = useMemo(
    () => businesses.slice((safeBizPage - 1) * bizLimit, safeBizPage * bizLimit),
    [businesses, safeBizPage, bizLimit]
  )
  const isMyJob = useCallback(
    (j) => Boolean(j.is_mine) || (Boolean(currentUserId) && String(j.posted_by_id || '') === currentUserId),
    [currentUserId]
  )
  const allMatchedJobs = useMemo(
    () => (data.jobs || []).filter((j) => !norm || `${j.title} ${j.company_name} ${j.location} ${j.job_type} ${j.posted_by_name} ${j.apply_link}`.toLowerCase().includes(norm)),
    [data.jobs, norm]
  )
  const myJobs = useMemo(() => allMatchedJobs.filter(isMyJob), [allMatchedJobs, isMyJob])
  const jobs = jobScope === 'mine' ? myJobs : allMatchedJobs
  const jobTotalPages = Math.max(1, Math.ceil(jobs.length / jobLimit))
  const safeJobPage = Math.min(jobPage, jobTotalPages)
  const paginatedJobs = useMemo(
    () => jobs.slice((safeJobPage - 1) * jobLimit, safeJobPage * jobLimit),
    [jobs, safeJobPage, jobLimit]
  )

  const bizColumns = useMemo(() => [
    {
      key: 'business_name',
      header: 'Business',
      render: (b) => {
        const mine = isMyBusiness(b)
        return (
          <div className="flex items-center gap-3 min-w-[220px]">
            {b.logo ? (
              <button
                type="button"
                onClick={() => setPreviewImg({ url: assetUrl(b.logo), title: b.business_name || 'Business Logo' })}
                className="rounded-xl shrink-0 cursor-zoom-in hover:ring-2 hover:ring-primary/40 transition-all"
                title="Click to preview logo"
              >
                <img src={assetUrl(b.logo)} alt={b.business_name} className="w-10 h-10 rounded-xl object-cover border border-border" />
              </button>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0 max-w-[260px]">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-text truncate">{b.business_name || '-'}</p>
                {bizScope === 'all' && (
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                    mine
                      ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                      : 'bg-surface-secondary text-text-secondary border border-border'
                  }`}>
                    {mine ? 'My Business' : 'Other'}
                  </span>
                )}
              </div>
              {b.description && (
                <Tooltip content={b.description}>
                  <p className="text-[11px] text-text-secondary line-clamp-1">{b.description}</p>
                </Tooltip>
              )}
            </div>
          </div>
        )
      }
    },
    {
      key: 'category',
      header: 'Category',
      className: 'whitespace-nowrap',
      render: (b) => (
        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
          {b.category || 'Services'}
        </span>
      )
    },
    {
      key: 'owner_name',
      header: 'Owner',
      render: (b) => <span className="text-xs font-medium text-text">{b.owner_name || '-'}</span>
    },
    {
      key: 'location',
      header: 'Location',
      render: (b) => (
        <span className="text-xs text-text-secondary">
          {[b.city, b.state, b.country].filter(Boolean).join(', ') || '-'}
        </span>
      )
    },
    {
      key: 'phone',
      header: 'Phone',
      className: 'whitespace-nowrap',
      render: (b) => <span className="text-xs text-text-secondary">{b.phone || '-'}</span>
    },
    {
      key: 'email',
      header: 'Email',
      className: 'min-w-[160px]',
      render: (b) => <span className="text-xs text-text-secondary break-all">{b.email || '-'}</span>
    },
    {
      key: 'website',
      header: 'Website',
      className: 'whitespace-nowrap',
      render: (b) => {
        const raw = String(b.website || '').trim()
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
    ...(bizScope === 'mine'
      ? [{
          key: 'actions',
          header: 'Actions',
          align: 'right',
          className: 'whitespace-nowrap',
          render: (b) => (
            <div className="inline-flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => openEditBiz(b)}
                className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                title="Edit Business"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBiz(b)}
                className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all cursor-pointer"
                title="Delete Business"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        }]
      : [])
  ], [bizScope, isMyBusiness])

  const jobColumns = useMemo(() => [
    {
      key: 'title',
      header: 'Job Title',
      render: (j) => {
        const mine = isMyJob(j)
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div className="min-w-0 max-w-[220px]">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-text truncate">{j.title || '-'}</p>
                {jobScope === 'all' && (
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                    mine
                      ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                      : 'bg-surface-secondary text-text-secondary border border-border'
                  }`}>
                    {mine ? 'My Job' : 'Other'}
                  </span>
                )}
              </div>
            </div>
          </div>
        )
      }
    },
    {
      key: 'company_name',
      header: 'Company',
      className: 'min-w-[140px]',
      render: (j) => <span className="text-xs font-semibold text-primary">{j.company_name || '-'}</span>
    },
    {
      key: 'job_type',
      header: 'Type',
      className: 'whitespace-nowrap',
      render: (j) => (
        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
          {j.job_type || 'Full Time'}
        </span>
      )
    },
    {
      key: 'location',
      header: 'Location',
      className: 'whitespace-nowrap',
      render: (j) => <span className="text-xs text-text-secondary">{j.location || '-'}</span>
    },
    {
      key: 'experience',
      header: 'Experience',
      className: 'whitespace-nowrap',
      render: (j) => <span className="text-xs font-medium text-text">{j.experience || '-'}</span>
    },
    {
      key: 'salary_range',
      header: 'Salary',
      className: 'whitespace-nowrap',
      render: (j) => <span className="text-xs font-medium text-text">{j.salary_range || '-'}</span>
    },
    {
      key: 'apply_link',
      header: 'Apply Link',
      className: 'whitespace-nowrap',
      render: (j) => {
        const raw = String(j.apply_link || '').trim()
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
      key: 'last_date',
      header: 'Deadline',
      className: 'whitespace-nowrap',
      render: (j) => <span className="text-xs text-text-secondary">{j.last_date ? formatDate(j.last_date) : '-'}</span>
    },
    {
      key: 'description',
      header: 'Description',
      className: 'min-w-[180px] max-w-[240px]',
      render: (j) =>
        j.description ? (
          <Tooltip content={j.description}>
            <p className="text-xs text-text-secondary line-clamp-1">{j.description}</p>
          </Tooltip>
        ) : (
          <span className="text-xs text-text-secondary">-</span>
        )
    },
    ...(jobScope === 'mine'
      ? [{
          key: 'actions',
          header: 'Actions',
          align: 'right',
          className: 'whitespace-nowrap',
          render: (j) => (
            <div className="inline-flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => openEditJob(j)}
                className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                title="Edit Job"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteJob(j)}
                className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl transition-all cursor-pointer"
                title="Delete Job"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        }]
      : [{
          key: 'apply',
          header: 'Apply',
          align: 'right',
          className: 'whitespace-nowrap',
          render: (j) =>
            isMyJob(j) ? (
              <span className="text-xs font-semibold text-text-secondary">Posted by you</span>
            ) : appliedIds.has(String(j.id)) ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                <CheckCircle2 className="w-3.5 h-3.5" /> Applied
              </span>
            ) : (
              <Button size="sm" onClick={() => setApplyJob(j)}>Apply</Button>
            )
        }])
  ], [jobScope, isMyJob, appliedIds])

  if (section === 'jobs') {
    return (
      <div className="space-y-5 animate-slide-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text tracking-tight">Jobs</h2>
            <p className="text-sm text-text-secondary mt-0.5">Browse all community job openings or manage your own posted jobs.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput wrapperClassName="relative w-full sm:w-72" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search job title, company, city..." />
            <Button onClick={openAddJob} icon={<Plus className="w-4 h-4" />}>Post Job</Button>
          </div>
        </div>

        {/* 2 Tabs: Jobs (All) & My Jobs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all', label: 'Jobs', count: allMatchedJobs.length, icon: Briefcase },
            { key: 'mine', label: 'My Jobs', count: myJobs.length, icon: User }
          ].map((tab) => {
            const Icon = tab.icon
            const active = jobScope === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setJobScope(tab.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  active ? 'bg-white/20 text-white' : 'bg-surface-secondary text-text-secondary'
                }`}>
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        <Table
          columns={jobColumns}
          data={paginatedJobs}
          loading={loading}
          showSkeleton
          disableMobileCard
          stickyHeader={false}
          selectable={false}
          hasStatusColumn={false}
          className="!min-h-0 sm:!min-h-0 lg:!h-auto"
          emptyState={{
            icon: Briefcase,
            title: jobScope === 'mine' ? 'No jobs posted by you yet' : 'No job openings found',
            description: jobScope === 'mine' ? 'Click "Post Job" to share a job opportunity with the community.' : 'Try changing your search or post a new job opening.',
            actionLabel: 'Post Job',
            onAction: openAddJob
          }}
          pagination={{
            currentPage: safeJobPage,
            totalPages: jobTotalPages,
            total: jobs.length,
            limit: jobLimit,
            loading,
            onPageChange: (next) => setJobPage((prev) => (typeof next === 'function' ? next(prev) : next)),
            onLimitChange: (newLimit) => {
              setJobLimit(newLimit)
              setJobPage(1)
            }
          }}
        />

        {data.myApplications?.length > 0 && (
          <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-text">My Job Applications ({data.myApplications.length})</h3>
            <div className="space-y-2">
              {data.myApplications.map((a) => (
                <div key={a.id} className="p-3 rounded-xl border border-border bg-surface-secondary/20 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-text">{a.job_title} — {a.company_name}</p>
                    <p className="text-text-secondary">{formatDate(a.createdAt)}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-secondary text-text font-semibold capitalize">{a.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <Modal isOpen={jobModal} onClose={() => setJobModal(false)} title={editingJobId ? 'Edit Job Posting' : 'Post a Job'} maxWidth="max-w-2xl">
          <form noValidate onSubmit={handleAddJob} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>
                  Job Title <span className="text-red-500 ml-0.5">*</span>
                </label>
                <input
                  className={jobErrors.title ? inputErrCls : inputCls}
                  placeholder="e.g. React Developer, Accountant"
                  value={jobForm.title}
                  onChange={(e) => {
                    setJobForm((p) => ({ ...p, title: e.target.value }))
                    setJobErrors((prev) => ({ ...prev, title: '' }))
                  }}
                />
                {jobErrors.title && <p className="mt-1 text-xs text-red-500 font-medium">{jobErrors.title}</p>}
              </div>
              <div>
                <label className={labelCls}>
                  Company Name <span className="text-red-500 ml-0.5">*</span>
                </label>
                <input
                  className={jobErrors.company_name ? inputErrCls : inputCls}
                  placeholder="e.g. ABC Tech Solutions"
                  value={jobForm.company_name}
                  onChange={(e) => {
                    setJobForm((p) => ({ ...p, company_name: e.target.value }))
                    setJobErrors((prev) => ({ ...prev, company_name: '' }))
                  }}
                />
                {jobErrors.company_name && <p className="mt-1 text-xs text-red-500 font-medium">{jobErrors.company_name}</p>}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Job Type</label>
                <select className={inputCls} value={jobForm.job_type} onChange={(e) => setJobForm((p) => ({ ...p, job_type: e.target.value }))}>
                  {['Full Time', 'Part Time', 'Contract', 'Internship', 'Freelance', 'Remote'].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Location (City)</label>
                <select className={inputCls} value={jobForm.location} onChange={(e) => setJobForm((p) => ({ ...p, location: e.target.value }))}>
                  <option value="">Select City</option>
                  {cityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Experience</label>
                <input className={inputCls} placeholder="e.g. 1 - 3 Years / Fresher" value={jobForm.experience} onChange={(e) => setJobForm((p) => ({ ...p, experience: e.target.value }))} />
              </div>
              <div>
                <label className={labelCls}>Salary Range</label>
                <input className={inputCls} placeholder="e.g. ₹25,000 - ₹40,000 / month" value={jobForm.salary_range} onChange={(e) => setJobForm((p) => ({ ...p, salary_range: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Apply / Website Link (Optional)</label>
                <input
                  type="url"
                  className={inputCls}
                  placeholder="e.g. https://company.com/careers"
                  value={jobForm.apply_link}
                  onChange={(e) => setJobForm((p) => ({ ...p, apply_link: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelCls}>Deadline (Optional)</label>
                <input
                  type="date"
                  className={inputCls}
                  value={jobForm.last_date}
                  onChange={(e) => setJobForm((p) => ({ ...p, last_date: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <textarea
                rows={3}
                className={inputCls}
                placeholder="Describe role responsibilities, required skills, and contact details..."
                value={jobForm.description}
                onChange={(e) => setJobForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-4 border-t border-border/70">
              <Button variant="outline" onClick={() => setJobModal(false)} disabled={jobSaving}>Cancel</Button>
              <Button type="submit" isLoading={jobSaving} disabled={jobSaving}>{editingJobId ? 'Update Job' : 'Post Job'}</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={Boolean(applyJob)} onClose={() => setApplyJob(null)} title={applyJob ? `Apply: ${applyJob.title}` : 'Apply'} maxWidth="max-w-md">
          <form onSubmit={handleApply} className="space-y-4">
            <div><label className={labelCls}>Resume Drive / Link (Optional)</label><input className={inputCls} placeholder="https://..." value={applyForm.resume_url} onChange={(e) => setApplyForm((p) => ({ ...p, resume_url: e.target.value }))} /></div>
            <div><label className={labelCls}>Cover Note</label><textarea rows={3} className={inputCls} value={applyForm.cover_note} onChange={(e) => setApplyForm((p) => ({ ...p, cover_note: e.target.value }))} /></div>
            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button variant="outline" onClick={() => setApplyJob(null)}>Cancel</Button>
              <Button type="submit">Submit Application</Button>
            </div>
          </form>
        </Modal>
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Businesses</h2>
          <p className="text-sm text-text-secondary mt-0.5">View your own business listings and businesses shared by other community members.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput wrapperClassName="relative w-full sm:w-72" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search business, owner, city..." />
          <Button onClick={openAddBiz} icon={<Plus className="w-4 h-4" />}>Add Business</Button>
        </div>
      </div>

      {/* 2 Tabs: Business (All) & My Business */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: 'Business', count: allMatchedBusinesses.length, icon: Building2 },
          { key: 'mine', label: 'My Business', count: myBusinesses.length, icon: User }
        ].map((tab) => {
          const Icon = tab.icon
          const active = bizScope === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setBizScope(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                active
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                active ? 'bg-white/20 text-white' : 'bg-surface-secondary text-text-secondary'
              }`}>
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      <Table
        columns={bizColumns}
        data={paginatedBusinesses}
        loading={loading}
        showSkeleton
        disableMobileCard
        stickyHeader={false}
        selectable={false}
        hasStatusColumn={false}
        className="!min-h-0 sm:!min-h-0 lg:!h-auto"
        emptyState={{
          icon: Building2,
          title: bizScope === 'mine' ? 'No business added by you yet' : 'No businesses found',
          description: bizScope === 'mine' ? 'Click "Add Business" to list your business for the community.' : 'Try changing your search or add a new business listing.',
          actionLabel: 'Add Business',
          onAction: openAddBiz
        }}
        pagination={{
          currentPage: safeBizPage,
          totalPages: bizTotalPages,
          total: businesses.length,
          limit: bizLimit,
          loading,
          onPageChange: (next) => setBizPage((prev) => (typeof next === 'function' ? next(prev) : next)),
          onLimitChange: (newLimit) => {
            setBizLimit(newLimit)
            setBizPage(1)
          }
        }}
      />

      <Modal isOpen={bizModal} onClose={() => setBizModal(false)} title={editingBizId ? 'Edit Business Listing' : 'Add Business Listing'} maxWidth="max-w-2xl">
        <form noValidate onSubmit={handleAddBiz} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>
                Business Name <span className="text-red-500 ml-0.5">*</span>
              </label>
              <input
                className={bizErrors.business_name ? inputErrCls : inputCls}
                placeholder="e.g. Patel Textiles Pvt. Ltd."
                value={bizForm.business_name}
                onChange={(e) => {
                  setBizForm((p) => ({ ...p, business_name: e.target.value }))
                  setBizErrors((prev) => ({ ...prev, business_name: '' }))
                }}
              />
              {bizErrors.business_name && <p className="mt-1 text-xs text-red-500 font-medium">{bizErrors.business_name}</p>}
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={bizForm.category} onChange={(e) => setBizForm((p) => ({ ...p, category: e.target.value }))}>
                {['IT & Software', 'Textiles', 'Healthcare', 'Education', 'Real Estate', 'Retail', 'Manufacturing', 'Finance', 'Food & Hospitality', 'Services', 'Other'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Phone Number</label>
              <input
                className={bizErrors.phone ? inputErrCls : inputCls}
                placeholder="Enter 10-digit mobile number"
                value={bizForm.phone}
                onChange={(e) => {
                  setBizForm((p) => ({ ...p, phone: e.target.value }))
                  setBizErrors((prev) => ({ ...prev, phone: '' }))
                }}
              />
              {bizErrors.phone && <p className="mt-1 text-xs text-red-500 font-medium">{bizErrors.phone}</p>}
            </div>
            <div>
              <label className={labelCls}>Website (Optional)</label>
              <input
                type="url"
                className={inputCls}
                placeholder="e.g. https://www.yourbusiness.com"
                value={bizForm.website}
                onChange={(e) => setBizForm((p) => ({ ...p, website: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Business Logo</label>
            <label className="w-full px-3.5 py-2.5 rounded-xl border border-dashed border-border bg-surface-secondary/50 hover:border-primary/60 text-xs font-medium text-text-secondary flex items-center gap-2 cursor-pointer transition-all truncate">
              <Upload className="w-4 h-4 text-primary shrink-0" />
              <span className="truncate">{bizLogo ? bizLogo.name : existingBizLogo ? 'Change current logo (JPG, PNG)' : 'Upload logo (JPG, PNG)'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setBizLogo(e.target.files?.[0] || null)} />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Country</label>
              <select className={inputCls} value={bizForm.country} onChange={(e) => setBizForm((p) => ({ ...p, country: e.target.value, state: '', city: '' }))}>
                <option value="">Select Country</option>
                {countryOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>State</label>
              <select className={inputCls} value={bizForm.state} onChange={(e) => setBizForm((p) => ({ ...p, state: e.target.value, city: '' }))}>
                <option value="">Select State</option>
                {getStateOptions(bizForm.country).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>City</label>
              <select className={inputCls} value={bizForm.city} onChange={(e) => setBizForm((p) => ({ ...p, city: e.target.value }))}>
                <option value="">Select City</option>
                {getCityOptions(bizForm.state, bizForm.country).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <textarea
              rows={3}
              className={inputCls}
              placeholder="Briefly describe your products, services, or business details..."
              value={bizForm.description}
              onChange={(e) => setBizForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-border/70">
            <Button variant="outline" onClick={() => setBizModal(false)} disabled={bizSaving}>Cancel</Button>
            <Button type="submit" isLoading={bizSaving} disabled={bizSaving}>{editingBizId ? 'Update Business' : 'Add Business'}</Button>
          </div>
        </form>
      </Modal>

      <ImagePreviewModal
        isOpen={Boolean(previewImg.url)}
        imageUrl={previewImg.url}
        title={previewImg.title}
        onClose={() => setPreviewImg({ url: '', title: '' })}
      />
    </div>
  )
}
