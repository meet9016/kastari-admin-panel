'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Heart, Plus, CheckCircle2, XCircle, Eye, EyeOff, MapPin, Briefcase, Upload } from 'lucide-react'
import api, { assetUrl } from '../../lib/api'
import { MEMBER_PORTAL_ENDPOINTS } from '../../utils/endpoints'
import { toast } from '../../lib/toast'
import useLocationMaster from '../../hooks/useLocationMaster'
import Modal from '../../components/Modal'
import Button from '../../components/common/Button'

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-border bg-input-bg text-sm text-text placeholder:text-text-secondary/60 outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all'
const inputErrCls = 'w-full px-3.5 py-2.5 rounded-xl border border-red-500 bg-input-bg text-sm text-text placeholder:text-text-secondary/60 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 transition-all'
const labelCls = 'block text-xs font-semibold text-text-secondary mb-1.5'

const emptyBiodata = {
  full_name: '', gender: 'Male', dob: '', height: '', marital_status: 'Never Married',
  education: '', occupation: '', annual_income: '', gotra: '', native_village: '',
  country: '', state: '', city: '', father_name: '', contact_number: '',
  partner_preferences: '', status: 1
}

export default function MemberMatrimonialTab() {
  const { countryOptions, cityOptions, getStateOptions, getCityOptions } = useLocationMaster()
  const [subTab, setSubTab] = useState('my-biodata') // 'my-biodata' | 'browse' | 'interests'
  const [data, setData] = useState({ profiles: [], myProfiles: [], sentInterests: [], receivedInterests: [] })
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({ search: '', gender: '', marital_status: '', city: '' })

  const [biodataModal, setBiodataModal] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(emptyBiodata)
  const [formErrors, setFormErrors] = useState({})
  const [photoFile, setPhotoFile] = useState(null)
  const [saving, setSaving] = useState(false)

  const clearFormError = (field) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(MEMBER_PORTAL_ENDPOINTS.MATRIMONIAL, {
        params: { search: filters.search || undefined, gender: filters.gender || undefined, marital_status: filters.marital_status || undefined, city: filters.city || undefined }
      })
      setData(res.data?.data || { profiles: [], myProfiles: [], sentInterests: [], receivedInterests: [] })
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [filters.search, filters.gender, filters.marital_status, filters.city])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const sentIds = new Set((data.sentInterests || []).map((i) => String(i.to_profile_id)))

  const handleSendInterest = async (profile) => {
    try {
      await api.post(MEMBER_PORTAL_ENDPOINTS.MATRIMONIAL_INTERESTS, {
        to_profile_id: profile.id,
        message: 'Interested in connecting.'
      }, { headers: { 'Content-Type': 'application/json' } })
      toast.success('Interest sent!')
      fetchData()
    } catch (_) {}
  }

  const handleRespondInterest = async (id, status) => {
    try {
      await api.patch(MEMBER_PORTAL_ENDPOINTS.MATRIMONIAL_INTEREST_RESPOND(id), { status }, { headers: { 'Content-Type': 'application/json' } })
      toast.success(`Interest ${status}`)
      fetchData()
    } catch (_) {}
  }

  const handleSaveBiodata = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!String(form.full_name || '').trim()) errs.full_name = 'Full name is required'
    const phone = String(form.contact_number || '').trim()
    if (phone && !/^\d{10}$/.test(phone.replace(/\s+/g, ''))) {
      errs.contact_number = 'Enter a valid 10-digit contact number'
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs)
      return
    }
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => { if (v !== undefined && v !== null) fd.append(k, String(v)) })
      if (photoFile) fd.append('photo', photoFile)
      const res = editingId
        ? await api.put(MEMBER_PORTAL_ENDPOINTS.MATRIMONIAL_BIODATA_BY_ID(editingId), fd)
        : await api.post(MEMBER_PORTAL_ENDPOINTS.MATRIMONIAL_BIODATA, fd)
      toast.success(res.data?.message || 'Biodata saved!')
      setBiodataModal(false)
      setEditingId('')
      setForm(emptyBiodata)
      setPhotoFile(null)
      fetchData()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleToggleVisibility = async (p) => {
    try {
      const next = Number(p.status) === 1 ? 0 : 1
      await api.put(MEMBER_PORTAL_ENDPOINTS.MATRIMONIAL_BIODATA_BY_ID(p.id), { full_name: p.full_name, status: next }, { headers: { 'Content-Type': 'application/json' } })
      toast.success(next === 1 ? 'Profile visible' : 'Profile hidden')
      fetchData()
    } catch (_) {}
  }

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Matrimonial</h2>
          <p className="text-sm text-text-secondary mt-0.5">Browse approved profiles, send interest requests, or submit your biodata.</p>
        </div>
        <Button onClick={() => { setEditingId(''); setForm(emptyBiodata); setFormErrors({}); setPhotoFile(null); setBiodataModal(true) }} icon={<Plus className="w-4 h-4" />}>
          Submit Biodata
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'my-biodata', label: `My Biodata (${data.myProfiles?.length || 0})` },
          { key: 'interests', label: `Interests (${(data.receivedInterests?.length || 0) + (data.sentInterests?.length || 0)})` },
          { key: 'browse', label: `Browse Matches (${data.profiles?.length || 0})` }
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSubTab(t.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              subTab === t.key ? 'bg-primary text-white border-primary shadow-sm' : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'browse' && (
        <div className="space-y-4">
          <div className="bg-surface border border-border rounded-2xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input className={inputCls} placeholder="Search name, education..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} />
            <select className={inputCls} value={filters.gender} onChange={(e) => setFilters((p) => ({ ...p, gender: e.target.value }))}>
              <option value="">All (Bride &amp; Groom)</option><option value="Female">Bride (Female)</option><option value="Male">Groom (Male)</option>
            </select>
            <select className={inputCls} value={filters.marital_status} onChange={(e) => setFilters((p) => ({ ...p, marital_status: e.target.value }))}>
              <option value="">All Status</option>
              {['Never Married', 'Divorced', 'Widowed', 'Separated'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <select className={inputCls} value={filters.city} onChange={(e) => setFilters((p) => ({ ...p, city: e.target.value }))}>
              <option value="">All Cities</option>
              {cityOptions.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-text-secondary">Loading profiles...</div>
          ) : data.profiles?.length === 0 ? (
            <div className="bg-surface border border-border rounded-2xl p-10 text-center text-sm text-text-secondary">No approved matrimonial profiles found.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.profiles.map((p) => (
                <div key={p.id} className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden flex flex-col">
                  <div className="p-4 flex items-center gap-3">
                    {p.photo ? (
                      <img src={assetUrl(p.photo)} alt={p.full_name} className="w-16 h-16 rounded-2xl object-cover border border-border shrink-0" />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary font-bold text-xl flex items-center justify-center shrink-0">
                        {(p.full_name || 'P').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-text truncate">{p.full_name}</p>
                      <p className="text-xs text-primary font-semibold">{p.gender}{p.age ? ` • ${p.age} yrs` : ''}{p.height ? ` • ${p.height}` : ''}</p>
                      <p className="text-[11px] text-text-secondary">{p.marital_status}</p>
                    </div>
                  </div>
                  <div className="px-4 pb-4 text-xs text-text-secondary space-y-1 flex-1">
                    {p.education && <p><strong className="text-text">Education:</strong> {p.education}</p>}
                    {p.occupation && <p className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" /> {p.occupation}</p>}
                    {(p.city || p.native_village) && <p className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {[p.city, p.native_village].filter(Boolean).join(', ')}</p>}
                  </div>
                  <div className="px-4 py-3 border-t border-border bg-surface-secondary/30 flex justify-end">
                    {sentIds.has(String(p.id)) ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"><CheckCircle2 className="w-3.5 h-3.5" /> Interest Sent</span>
                    ) : (
                      <Button size="sm" onClick={() => handleSendInterest(p)} icon={<Heart className="w-3.5 h-3.5" />}>Send Interest</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'my-biodata' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(!data.myProfiles || data.myProfiles.length === 0) ? (
            <div className="col-span-2 bg-surface border border-border rounded-2xl p-10 text-center text-sm text-text-secondary">
              You haven&apos;t submitted a biodata yet. Click &quot;Submit Biodata&quot; above to get started.
            </div>
          ) : data.myProfiles.map((p) => (
            <div key={p.id} className="bg-surface border border-border rounded-2xl p-5 shadow-sm flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-text">{p.full_name} ({p.profile_code})</p>
                <p className="text-xs text-text-secondary mt-0.5">Approval: <strong className="capitalize">{p.approval_status}</strong> • {Number(p.status) === 1 ? 'Visible' : 'Hidden'}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => handleToggleVisibility(p)} className="p-2 rounded-xl border border-border text-text-secondary hover:bg-surface-secondary cursor-pointer" title="Toggle Visibility">
                  {Number(p.status) === 1 ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <Button size="sm" variant="outline" onClick={() => { setEditingId(p.id); setForm({ ...emptyBiodata, ...p, dob: p.dob ? new Date(p.dob).toISOString().slice(0, 10) : '' }); setFormErrors({}); setPhotoFile(null); setBiodataModal(true) }}>
                  Edit
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'interests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-text">Received Interests ({data.receivedInterests?.length || 0})</h3>
            {(!data.receivedInterests || data.receivedInterests.length === 0) ? (
              <p className="text-xs text-text-secondary">No incoming interest requests yet.</p>
            ) : data.receivedInterests.map((i) => (
              <div key={i.id} className="p-3 rounded-xl border border-border flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-text">{i.from_name}</p>
                  <p className="text-text-secondary">For: {i.to_name} • <span className="capitalize font-semibold">{i.status}</span></p>
                </div>
                {i.status === 'pending' && (
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => handleRespondInterest(i.id, 'accepted')} className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 cursor-pointer"><CheckCircle2 className="w-4 h-4" /></button>
                    <button type="button" onClick={() => handleRespondInterest(i.id, 'rejected')} className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 border border-rose-500/20 cursor-pointer"><XCircle className="w-4 h-4" /></button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-text">Sent Interests ({data.sentInterests?.length || 0})</h3>
            {(!data.sentInterests || data.sentInterests.length === 0) ? (
              <p className="text-xs text-text-secondary">No sent interests yet.</p>
            ) : data.sentInterests.map((i) => (
              <div key={i.id} className="p-3 rounded-xl border border-border flex items-center justify-between gap-2 text-xs">
                <div><p className="font-semibold text-text">{i.to_name}</p></div>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-secondary text-text font-semibold capitalize">{i.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal isOpen={biodataModal} onClose={() => setBiodataModal(false)} title={editingId ? 'Edit Biodata' : 'Submit Matrimonial Biodata'} maxWidth="max-w-3xl">
        <form noValidate onSubmit={handleSaveBiodata} className="space-y-6">
          {/* Personal Information */}
          <div className="space-y-3.5">
            <div className="pb-2 border-b border-border/70">
              <h4 className="text-sm font-bold text-text">Personal Information</h4>
              <p className="text-xs text-text-secondary">Basic profile, education, and career details.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2 lg:col-span-1">
                <label className={labelCls}>
                  Full Name <span className="text-red-500 ml-0.5">*</span>
                </label>
                <input
                  className={formErrors.full_name ? inputErrCls : inputCls}
                  placeholder="Enter full name"
                  value={form.full_name}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, full_name: e.target.value }))
                    clearFormError('full_name')
                  }}
                />
                {formErrors.full_name && <p className="mt-1 text-xs text-red-500 font-medium">{formErrors.full_name}</p>}
              </div>
              <div>
                <label className={labelCls}>Gender</label>
                <select className={inputCls} value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Marital Status</label>
                <select className={inputCls} value={form.marital_status} onChange={(e) => setForm((p) => ({ ...p, marital_status: e.target.value }))}>
                  {['Never Married', 'Divorced', 'Widowed', 'Separated'].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Date of Birth</label>
                <input type="date" className={inputCls} value={form.dob} onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))} />
              </div>
              <div>
                <label className={labelCls}>Height</label>
                <input className={inputCls} placeholder="e.g. 5 ft 6 in" value={form.height} onChange={(e) => setForm((p) => ({ ...p, height: e.target.value }))} />
              </div>
              <div>
                <label className={labelCls}>Education</label>
                <input className={inputCls} placeholder="e.g. B.Tech, MBA, B.Com" value={form.education} onChange={(e) => setForm((p) => ({ ...p, education: e.target.value }))} />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className={labelCls}>Occupation</label>
                <input className={inputCls} placeholder="e.g. Software Engineer, Business Owner" value={form.occupation} onChange={(e) => setForm((p) => ({ ...p, occupation: e.target.value }))} />
              </div>
            </div>
          </div>

          {/* Location Details */}
          <div className="space-y-3.5">
            <div className="pb-2 border-b border-border/70">
              <h4 className="text-sm font-bold text-text">Location Details</h4>
              <p className="text-xs text-text-secondary">Select current country, state, and city.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Country</label>
                <select className={inputCls} value={form.country} onChange={(e) => setForm((p) => ({ ...p, country: e.target.value, state: '', city: '' }))}>
                  <option value="">Select Country</option>
                  {countryOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>State</label>
                <select className={inputCls} value={form.state} onChange={(e) => setForm((p) => ({ ...p, state: e.target.value, city: '' }))}>
                  <option value="">Select State</option>
                  {getStateOptions(form.country).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>City</label>
                <select className={inputCls} value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}>
                  <option value="">Select City</option>
                  {getCityOptions(form.state, form.country).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Family & Contact */}
          <div className="space-y-3.5">
            <div className="pb-2 border-b border-border/70">
              <h4 className="text-sm font-bold text-text">Family &amp; Contact</h4>
              <p className="text-xs text-text-secondary">Provide family contact details and profile photo.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Father Name</label>
                <input className={inputCls} placeholder="Enter father's full name" value={form.father_name} onChange={(e) => setForm((p) => ({ ...p, father_name: e.target.value }))} />
              </div>
              <div>
                <label className={labelCls}>Contact Number</label>
                <input
                  className={formErrors.contact_number ? inputErrCls : inputCls}
                  placeholder="Enter 10-digit mobile number"
                  value={form.contact_number}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, contact_number: e.target.value }))
                    clearFormError('contact_number')
                  }}
                />
                {formErrors.contact_number && <p className="mt-1 text-xs text-red-500 font-medium">{formErrors.contact_number}</p>}
              </div>
              <div>
                <label className={labelCls}>Profile Photo</label>
                <label className="w-full px-3.5 py-2.5 rounded-xl border border-dashed border-border bg-surface-secondary/50 hover:border-primary/60 text-xs font-medium text-text-secondary flex items-center gap-2 cursor-pointer transition-all truncate">
                  <Upload className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate">{photoFile ? photoFile.name : 'Upload photo (JPG, PNG)'}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
                </label>
              </div>
            </div>
          </div>

          {/* Partner Preferences */}
          <div className="space-y-3.5">
            <div className="pb-2 border-b border-border/70">
              <h4 className="text-sm font-bold text-text">Partner Preferences</h4>
            </div>
            <div>
              <textarea
                rows={3}
                className={inputCls}
                placeholder="Describe preferred age, education, city, profession, or expectations..."
                value={form.partner_preferences}
                onChange={(e) => setForm((p) => ({ ...p, partner_preferences: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-border/70">
            <Button variant="outline" onClick={() => setBiodataModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving}>{editingId ? 'Update Biodata' : 'Submit for Approval'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
