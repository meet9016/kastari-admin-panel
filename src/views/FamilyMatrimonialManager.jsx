'use client'

import React, { useCallback, useContext, useEffect, useState } from 'react'
import {
  Users,
  HeartHandshake,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  ChevronDown,
  ChevronUp
} from 'lucide-react'
import api, { assetUrl } from '../lib/api'
import { MEMBER_ENDPOINTS, MATRIMONIAL_ENDPOINTS } from '../utils/endpoints'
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

const emptyProfile = {
  full_name: '',
  gender: 'Male',
  dob: '',
  age: '',
  height: '',
  marital_status: 'Never Married',
  education: '',
  occupation: '',
  annual_income: '',
  gotra: '',
  native_village: '',
  country: '',
  state: '',
  city: '',
  father_name: '',
  mother_name: '',
  siblings: '',
  contact_number: '',
  email: '',
  about: '',
  partner_preferences: '',
  approval_status: 'approved',
  status: 1,
  photo: null,
  remove_photo: false
}

export default function FamilyMatrimonialManager() {
  const { user } = useContext(AuthContext)
  const canAdd = hasPermission(user, 'family-matrimonial.add')
  const canEdit = hasPermission(user, 'family-matrimonial.edit')
  const canDelete = hasPermission(user, 'family-matrimonial.delete')
  const { countryOptions, getStateOptions, getCityOptions } = useLocationMaster()

  const [activeTab, setActiveTab] = useState('families') // 'families' | 'matrimonial'

  // Families state
  const [families, setFamilies] = useState([])
  const [familySummary, setFamilySummary] = useState({ total_families: 0, total_members: 0, avg_size: 0 })
  const [familyLoading, setFamilyLoading] = useState(false)
  const [familySearch, setFamilySearch] = useState('')
  const debouncedFamilySearch = useDebounce(familySearch, 300)
  const [expandedFamilyId, setExpandedFamilyId] = useState('')

  // Matrimonial state
  const [profiles, setProfiles] = useState([])
  const [matSummary, setMatSummary] = useState({ total: 0, approved: 0, pending: 0, rejected: 0 })
  const [matLoading, setMatLoading] = useState(false)
  const [matSearch, setMatSearch] = useState('')
  const debouncedMatSearch = useDebounce(matSearch, 300)
  const [matGender, setMatGender] = useState('')
  const [matApproval, setMatApproval] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [existingPhoto, setExistingPhoto] = useState('')
  const [formData, setFormData] = useState(emptyProfile)
  const [saving, setSaving] = useState(false)
  const [viewProfile, setViewProfile] = useState(null)

  const fetchFamilies = useCallback(async () => {
    try {
      setFamilyLoading(true)
      const res = await api.get(MEMBER_ENDPOINTS.FAMILIES, {
        params: { search: debouncedFamilySearch || undefined, limit: 100 }
      })
      const payload = res.data?.data || {}
      setFamilies(Array.isArray(payload.items) ? payload.items : [])
      if (payload.summary) setFamilySummary(payload.summary)
    } catch (_) {
      setFamilies([])
    } finally {
      setFamilyLoading(false)
    }
  }, [debouncedFamilySearch])

  const fetchProfiles = useCallback(async () => {
    try {
      setMatLoading(true)
      const res = await api.get(MATRIMONIAL_ENDPOINTS.GET_LIST, {
        params: {
          search: debouncedMatSearch || undefined,
          gender: matGender || undefined,
          approval_status: matApproval || undefined,
          limit: 100
        }
      })
      const payload = res.data?.data || {}
      setProfiles(Array.isArray(payload.items) ? payload.items : [])
      if (payload.summary) setMatSummary(payload.summary)
    } catch (_) {
      setProfiles([])
    } finally {
      setMatLoading(false)
    }
  }, [debouncedMatSearch, matGender, matApproval])

  useEffect(() => {
    if (activeTab === 'families') fetchFamilies()
    else fetchProfiles()
  }, [activeTab, fetchFamilies, fetchProfiles])

  const openCreateProfile = () => {
    setSelectedId('')
    setExistingPhoto('')
    setFormData(emptyProfile)
    setIsModalOpen(true)
  }

  const openEditProfile = (row) => {
    setSelectedId(row.id)
    setExistingPhoto(row.photo || '')
    setFormData({
      full_name: row.full_name || '',
      gender: row.gender || 'Male',
      dob: row.dob ? new Date(row.dob).toISOString().slice(0, 10) : '',
      age: row.age ?? '',
      height: row.height || '',
      marital_status: row.marital_status || 'Never Married',
      education: row.education || '',
      occupation: row.occupation || '',
      annual_income: row.annual_income || '',
      gotra: row.gotra || '',
      native_village: row.native_village || '',
      country: row.country || '',
      state: row.state || '',
      city: row.city || '',
      father_name: row.father_name || '',
      mother_name: row.mother_name || '',
      siblings: row.siblings || '',
      contact_number: row.contact_number || '',
      email: row.email || '',
      about: row.about || '',
      partner_preferences: row.partner_preferences || '',
      approval_status: row.approval_status || 'pending',
      status: Number(row.status ?? 1),
      photo: null,
      remove_photo: false
    })
    setIsModalOpen(true)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!formData.full_name.trim()) {
      toast.error('Full name is required')
      return
    }
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(formData).forEach(([k, v]) => {
        if (k === 'photo') {
          if (v instanceof File) fd.append('photo', v)
        } else if (v !== undefined && v !== null) {
          fd.append(k, String(v))
        }
      })

      if (selectedId) {
        await api.put(MATRIMONIAL_ENDPOINTS.UPDATE(selectedId), fd)
        toast.success('Matrimonial profile updated')
      } else {
        await api.post(MATRIMONIAL_ENDPOINTS.CREATE, fd)
        toast.success('Matrimonial profile created')
      }
      setIsModalOpen(false)
      fetchProfiles()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleApproval = async (row, nextStatus) => {
    try {
      await api.patch(MATRIMONIAL_ENDPOINTS.APPROVAL(row.id), { approval_status: nextStatus }, { headers: { 'Content-Type': 'application/json' } })
      toast.success(`Profile ${nextStatus}`)
      fetchProfiles()
    } catch (_) {}
  }

  const handleDeleteProfile = async (row) => {
    if (!await confirm(`Delete matrimonial profile "${row.full_name}"?`)) return
    try {
      await api.delete(MATRIMONIAL_ENDPOINTS.DELETE(row.id))
      toast.success('Profile deleted')
      fetchProfiles()
    } catch (_) {}
  }

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Family &amp; Matrimonial Data</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            View community family trees &amp; households and manage matrimonial biodata profiles.
          </p>
        </div>
        {activeTab === 'matrimonial' && canAdd && (
          <Button onClick={openCreateProfile} icon={<Plus className="w-4 h-4" />}>
            Add Biodata Profile
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('families')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            activeTab === 'families'
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Families ({familySummary.total_families})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('matrimonial')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            activeTab === 'matrimonial'
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
          }`}
        >
          <HeartHandshake className="w-4 h-4" />
          <span>Matrimonial Profiles ({matSummary.total})</span>
        </button>
      </div>

      {activeTab === 'families' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs font-semibold uppercase text-text-secondary">Total Families</p>
              <p className="text-2xl font-bold text-text mt-1">{familySummary.total_families}</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs font-semibold uppercase text-text-secondary">Total Members</p>
              <p className="text-2xl font-bold text-text mt-1">{familySummary.total_members}</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs font-semibold uppercase text-text-secondary">Avg. Family Size</p>
              <p className="text-2xl font-bold text-text mt-1">{familySummary.avg_size}</p>
            </div>
          </div>

          <div className="flex justify-between items-center gap-3">
            <SearchInput
              value={familySearch}
              onChange={(e) => setFamilySearch(e.target.value)}
              placeholder="Search family head, member ID, city, gotra..."
            />
          </div>

          {familyLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => <div key={n} className="h-20 rounded-2xl bg-surface border border-border animate-pulse" />)}
            </div>
          ) : families.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-text-secondary">
              No families found. Add members from the Members module to build family households.
            </div>
          ) : (
            <div className="space-y-3">
              {families.map((fam) => {
                const isExpanded = expandedFamilyId === fam.id
                return (
                  <div key={fam.id} className="rounded-2xl border border-border bg-surface overflow-hidden shadow-sm">
                    <button
                      type="button"
                      onClick={() => setExpandedFamilyId(isExpanded ? '' : fam.id)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-surface-secondary/30 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">
                          {(fam.head_name || 'F').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-text truncate">{fam.head_name}</p>
                          <p className="text-xs text-text-secondary">
                            ID: {fam.member_id} • {fam.phone || '-'} {fam.city ? `• ${fam.city}` : ''} {fam.peta_jati ? `• ${fam.peta_jati}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
                          {fam.members_count} {fam.members_count === 1 ? 'Member' : 'Members'}
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-text-secondary" /> : <ChevronDown className="w-4 h-4 text-text-secondary" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-border bg-surface-secondary/20 px-5 py-4">
                        {fam.dependents.length === 0 ? (
                          <p className="text-xs text-text-secondary">
                            No dependent family members linked yet. Set a member&apos;s <strong>Parent / Head Member ID</strong> to <strong>{fam.member_id}</strong> to link them here.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {fam.dependents.map((m) => (
                              <div key={m.id} className="rounded-xl border border-border bg-surface p-3 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-text truncate">{m.full_name}</p>
                                  <p className="text-[11px] text-text-secondary">
                                    {m.relation || 'Member'} • {m.gender || '-'} • ID: {m.member_id}
                                  </p>
                                </div>
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-surface-secondary text-text-secondary shrink-0">
                                  {m.marital_status || '-'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'matrimonial' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs font-semibold uppercase text-text-secondary">Total Profiles</p>
              <p className="text-2xl font-bold text-text mt-1">{matSummary.total}</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs font-semibold uppercase text-emerald-600">Approved</p>
              <p className="text-2xl font-bold text-text mt-1">{matSummary.approved}</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs font-semibold uppercase text-amber-600">Pending Approval</p>
              <p className="text-2xl font-bold text-text mt-1">{matSummary.pending}</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs font-semibold uppercase text-rose-600">Rejected</p>
              <p className="text-2xl font-bold text-text mt-1">{matSummary.rejected}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <SearchInput
              value={matSearch}
              onChange={(e) => setMatSearch(e.target.value)}
              placeholder="Search code, name, education, city..."
            />
            <div className="flex items-center gap-2">
              <Select
                value={matGender}
                onChange={setMatGender}
                searchable={false}
                placeholder="All Genders"
                className="w-36"
                options={[
                  { value: '', label: 'All Genders' },
                  { value: 'Male', label: 'Male' },
                  { value: 'Female', label: 'Female' }
                ]}
              />
              <Select
                value={matApproval}
                onChange={setMatApproval}
                searchable={false}
                placeholder="All Status"
                className="w-36"
                options={[
                  { value: '', label: 'All Status' },
                  { value: 'pending', label: 'Pending' },
                  { value: 'approved', label: 'Approved' },
                  { value: 'rejected', label: 'Rejected' }
                ]}
              />
            </div>
          </div>

          <Table
            columns={[
              {
                header: 'Profile',
                key: 'full_name',
                render: (row) => (
                  <div className="flex items-center gap-3 min-w-[190px]">
                    {row.photo ? (
                      <img src={assetUrl(row.photo)} alt={row.full_name} className="w-10 h-10 rounded-full object-cover border border-border shrink-0" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                        {(row.full_name || 'P').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-text">{row.full_name}</p>
                      <p className="text-[11px] text-primary font-bold">{row.profile_code}</p>
                    </div>
                  </div>
                )
              },
              {
                header: 'Details',
                key: 'gender',
                render: (row) => (
                  <div className="text-xs">
                    <p className="font-medium text-text">{row.gender} {row.age ? `• ${row.age} yrs` : ''} {row.height ? `• ${row.height}` : ''}</p>
                    <p className="text-text-secondary">{row.marital_status}</p>
                  </div>
                )
              },
              {
                header: 'Education & Work',
                key: 'education',
                render: (row) => (
                  <div className="text-xs">
                    <p className="font-medium text-text">{row.education || '-'}</p>
                    <p className="text-text-secondary">{row.occupation || '-'}</p>
                  </div>
                )
              },
              {
                header: 'Location',
                key: 'city',
                render: (row) => (
                  <div className="text-xs">
                    <p className="text-text">{row.city || '-'}</p>
                    <p className="text-text-secondary">{row.gotra || row.native_village || ''}</p>
                  </div>
                )
              },
              {
                header: 'Approval',
                key: 'approval_status',
                render: (row) => (
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${APPROVAL_BADGES[row.approval_status] || APPROVAL_BADGES.pending}`}>
                    {row.approval_status}
                  </span>
                )
              },
              {
                header: 'Actions',
                key: 'actions',
                align: 'left',
                render: (row) => (
                  <div className="flex items-center gap-1.5">
                    {canEdit && row.approval_status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => handleApproval(row, 'approved')}
                        className="p-2 text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-xl cursor-pointer"
                        title="Approve"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    )}
                    {canEdit && row.approval_status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleApproval(row, 'rejected')}
                        className="p-2 text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl cursor-pointer"
                        title="Reject"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setViewProfile(row)}
                      className="p-2 text-sky-600 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 rounded-xl cursor-pointer"
                      title="View Biodata"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEditProfile(row)}
                        className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteProfile(row)}
                        className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )
              }
            ]}
            data={profiles}
            keyField="id"
            loading={matLoading}
            emptyState={{
              icon: HeartHandshake,
              title: 'No Matrimonial Profiles Found',
              description: 'Add community biodata profiles for matchmaking review and approval.',
              actionLabel: canAdd ? 'Add Biodata Profile' : undefined,
              onAction: canAdd ? openCreateProfile : undefined
            }}
          />
        </div>
      )}

      {/* Add/Edit Matrimonial Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedId ? 'Edit Matrimonial Profile' : 'Add Matrimonial Profile'}
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Full Name" required value={formData.full_name} onChange={(e) => setFormData((p) => ({ ...p, full_name: e.target.value }))} />
            <Select label="Gender" searchable={false} value={formData.gender} onChange={(v) => setFormData((p) => ({ ...p, gender: v }))} options={[{ value: 'Male', label: 'Male' }, { value: 'Female', label: 'Female' }, { value: 'Other', label: 'Other' }]} />
            <Select label="Marital Status" searchable={false} value={formData.marital_status} onChange={(v) => setFormData((p) => ({ ...p, marital_status: v }))} options={['Never Married', 'Divorced', 'Widowed', 'Awaiting Divorce', 'Separated'].map((x) => ({ value: x, label: x }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Input label="Date of Birth" type="date" value={formData.dob} onChange={(e) => setFormData((p) => ({ ...p, dob: e.target.value }))} />
            <Input label="Age" type="number" value={formData.age} onChange={(e) => setFormData((p) => ({ ...p, age: e.target.value }))} />
            <Input label="Height" placeholder="e.g. 5 ft 8 in" value={formData.height} onChange={(e) => setFormData((p) => ({ ...p, height: e.target.value }))} />
            <Input label="Gotra" value={formData.gotra} onChange={(e) => setFormData((p) => ({ ...p, gotra: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Education" value={formData.education} onChange={(e) => setFormData((p) => ({ ...p, education: e.target.value }))} />
            <Input label="Occupation" value={formData.occupation} onChange={(e) => setFormData((p) => ({ ...p, occupation: e.target.value }))} />
            <Input label="Annual Income" placeholder="e.g. 12 LPA" value={formData.annual_income} onChange={(e) => setFormData((p) => ({ ...p, annual_income: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Father Name" value={formData.father_name} onChange={(e) => setFormData((p) => ({ ...p, father_name: e.target.value }))} />
            <Input label="Mother Name" value={formData.mother_name} onChange={(e) => setFormData((p) => ({ ...p, mother_name: e.target.value }))} />
            <Input label="Siblings" placeholder="e.g. 1 Younger Sister" value={formData.siblings} onChange={(e) => setFormData((p) => ({ ...p, siblings: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Country" placeholder="Select Country" value={formData.country} onChange={(v) => setFormData((p) => ({ ...p, country: v, state: '', city: '' }))} options={countryOptions} />
            <Select label="State" placeholder="Select State" value={formData.state} onChange={(v) => setFormData((p) => ({ ...p, state: v, city: '' }))} options={getStateOptions(formData.country)} />
            <Select label="City" placeholder="Select City" value={formData.city} onChange={(v) => setFormData((p) => ({ ...p, city: v }))} options={getCityOptions(formData.state, formData.country)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Native Village" value={formData.native_village} onChange={(e) => setFormData((p) => ({ ...p, native_village: e.target.value }))} />
            <Input label="Contact Phone" type="tel" value={formData.contact_number} onChange={(e) => setFormData((p) => ({ ...p, contact_number: e.target.value }))} />
            <Input label="Email" type="email" value={formData.email} onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <div className="sm:col-span-2 space-y-3">
              <Input type="textarea" rows={2} label="About" value={formData.about} onChange={(e) => setFormData((p) => ({ ...p, about: e.target.value }))} />
              <Input type="textarea" rows={2} label="Partner Preferences" value={formData.partner_preferences} onChange={(e) => setFormData((p) => ({ ...p, partner_preferences: e.target.value }))} />
              <div className="grid grid-cols-2 gap-3">
                <Select label="Approval Status" searchable={false} value={formData.approval_status} onChange={(v) => setFormData((p) => ({ ...p, approval_status: v }))} options={[{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]} />
                <Switch label="Visibility" checked={Number(formData.status) === 1} onChange={(v) => setFormData((p) => ({ ...p, status: v ? 1 : 0 }))} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-secondary mb-1.5">Photo</label>
              <FileDropzone
                accept="image/*"
                onFilesSelected={(files) => setFormData((p) => ({ ...p, photo: files[0] || null, remove_photo: false }))}
                label="Upload Photo"
                previews={[
                  ...(existingPhoto && !formData.remove_photo ? [{ url: assetUrl(existingPhoto), onRemove: () => setFormData((p) => ({ ...p, remove_photo: true })) }] : []),
                  ...(formData.photo instanceof File ? [{ url: URL.createObjectURL(formData.photo), onRemove: () => setFormData((p) => ({ ...p, photo: null })) }] : [])
                ]}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setIsModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving}>{selectedId ? 'Update Profile' : 'Save Profile'}</Button>
          </div>
        </form>
      </Modal>

      {/* View Biodata Modal */}
      <Modal
        isOpen={Boolean(viewProfile)}
        onClose={() => setViewProfile(null)}
        title="Matrimonial Biodata"
        maxWidth="max-w-lg"
      >
        {viewProfile && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-3">
              {viewProfile.photo ? (
                <img src={assetUrl(viewProfile.photo)} alt={viewProfile.full_name} className="w-16 h-16 rounded-2xl object-cover border border-border" />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary font-bold text-xl flex items-center justify-center">
                  {(viewProfile.full_name || 'P').charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-base font-bold text-text">{viewProfile.full_name}</p>
                <p className="text-primary font-semibold">{viewProfile.profile_code} • {viewProfile.gender} {viewProfile.age ? `• ${viewProfile.age} yrs` : ''}</p>
                <span className={`inline-block mt-1 px-2 py-0.5 rounded-full capitalize border font-semibold ${APPROVAL_BADGES[viewProfile.approval_status] || APPROVAL_BADGES.pending}`}>
                  {viewProfile.approval_status}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface-secondary/30 p-3 text-text-secondary">
              <p><strong className="text-text">Marital:</strong> {viewProfile.marital_status || '-'}</p>
              <p><strong className="text-text">Height:</strong> {viewProfile.height || '-'}</p>
              <p><strong className="text-text">Education:</strong> {viewProfile.education || '-'}</p>
              <p><strong className="text-text">Occupation:</strong> {viewProfile.occupation || '-'}</p>
              <p><strong className="text-text">Income:</strong> {viewProfile.annual_income || '-'}</p>
              <p><strong className="text-text">Gotra:</strong> {viewProfile.gotra || '-'}</p>
              <p><strong className="text-text">Father:</strong> {viewProfile.father_name || '-'}</p>
              <p><strong className="text-text">Mother:</strong> {viewProfile.mother_name || '-'}</p>
              <p><strong className="text-text">City:</strong> {viewProfile.city || '-'}</p>
              <p><strong className="text-text">Village:</strong> {viewProfile.native_village || '-'}</p>
              <p><strong className="text-text">Contact:</strong> {viewProfile.contact_number || '-'}</p>
              <p><strong className="text-text">Email:</strong> {viewProfile.email || '-'}</p>
            </div>
            {viewProfile.about && <p className="text-text-secondary"><strong className="text-text">About:</strong> {viewProfile.about}</p>}
            {viewProfile.partner_preferences && <p className="text-text-secondary"><strong className="text-text">Preferences:</strong> {viewProfile.partner_preferences}</p>}
            <div className="flex justify-end pt-2 border-t border-border">
              <Button variant="secondary" onClick={() => setViewProfile(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
