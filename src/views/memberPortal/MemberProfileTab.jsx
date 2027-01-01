'use client'

import React, { useEffect, useState } from 'react'
import { Printer, Save, Upload } from 'lucide-react'
import api, { assetUrl, formatDate } from '../../lib/api'
import { MEMBER_PORTAL_ENDPOINTS } from '../../utils/endpoints'
import { toast } from '../../lib/toast'
import useLocationMaster from '../../hooks/useLocationMaster'
import Button from '../../components/common/Button'
import { logoImg } from '../../assets/kshatriya'

const inputCls = 'w-full px-3 py-2 rounded-xl border border-border bg-input-bg text-sm text-text outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all'
const inputErrCls = 'w-full px-3 py-2 rounded-xl border border-red-500 bg-input-bg text-sm text-text outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 transition-all'
const labelCls = 'block text-xs font-semibold text-text-secondary mb-1.5'

export default function MemberProfileTab({ section = 'profile' }) {
  const { countryOptions, getStateOptions, getCityOptions } = useLocationMaster()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({})
  const [errors, setErrors] = useState({})
  const [photoFile, setPhotoFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const fetchProfile = async () => {
    try {
      setLoading(true)
      const res = await api.get(MEMBER_PORTAL_ENDPOINTS.PROFILE)
      const p = res.data?.data || {}
      setProfile(p)
      setForm({
        first_name: p.first_name || '',
        middle_name: p.middle_name || '',
        last_name: p.last_name || '',
        number: p.number || '',
        gender: p.gender || '',
        dob: p.dob ? new Date(p.dob).toISOString().slice(0, 10) : '',
        anniversary: p.anniversary ? new Date(p.anniversary).toISOString().slice(0, 10) : '',
        blood_group: p.blood_group || '',
        marital_status: p.marital_status || '',
        occupation: p.occupation || '',
        address: p.address || '',
        village: p.village || '',
        country: p.country || '',
        state: p.state || '',
        city: p.city || '',
        pincode: p.pincode || '',
        privacy: p.privacy || { show_phone: true, show_email: true, show_address: false, show_dob: true, show_in_directory: true }
      })
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfile()
  }, [])

  const clearError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const validateProfile = () => {
    const nextErrors = {}
    if (!String(form.first_name || '').trim()) {
      nextErrors.first_name = 'First name is required'
    }
    const mobile = String(form.number || '').trim()
    if (!mobile) {
      nextErrors.number = 'Mobile number is required'
    } else if (!/^\d{10}$/.test(mobile.replace(/\s+/g, ''))) {
      nextErrors.number = 'Enter a valid 10-digit mobile number'
    }
    const pincode = String(form.pincode || '').trim()
    if (pincode && !/^\d{6}$/.test(pincode)) {
      nextErrors.pincode = 'Enter a valid 6-digit pincode'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSave = async (e) => {
    e?.preventDefault()
    if (!validateProfile()) return
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'privacy') fd.append('privacy', JSON.stringify(v))
        else if (v !== undefined && v !== null) fd.append(k, String(v))
      })
      if (photoFile) fd.append('profile_image', photoFile)
      const res = await api.put(MEMBER_PORTAL_ENDPOINTS.PROFILE, fd)
      setProfile(res.data?.data || profile)
      setPhotoFile(null)
      toast.success('Profile saved successfully!')
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="p-12 text-center text-sm text-text-secondary">Loading profile...</div>
  }

  const stateOptions = getStateOptions(form.country)
  const cityOptions = getCityOptions(form.state, form.country)
  const previewImg = photoFile ? URL.createObjectURL(photoFile) : (profile?.profile_image ? assetUrl(profile.profile_image) : '')

  if (section === 'id-card') {
    const locationText = [profile?.city, profile?.village].filter(Boolean).join(', ') || '-'
    return (
      <div className="max-w-3xl space-y-6 animate-slide-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text tracking-tight">Digital Community ID Card</h2>
            <p className="text-sm text-text-secondary mt-0.5">Your official digital membership card.</p>
          </div>
          <Button onClick={() => window.print()} icon={<Printer className="w-4 h-4" />}>
            Print ID Card
          </Button>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-6 sm:p-10 shadow-sm flex justify-center">
          <div
            id="printable-id-card"
            className="w-full max-w-[460px] rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-[0_12px_32px_rgba(15,23,42,0.08)]"
          >
            {/* Top accent bar */}
            <div className="h-2 w-full bg-[#363F4B]" />

            {/* Card Header with Official Logo */}
            <div className="px-6 py-4 flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60">
              <img
                src={logoImg}
                alt="Shri Surat Kshatriya Samaj Trust"
                className="h-12 w-auto max-w-[180px] object-contain shrink-0"
              />
              <div className="text-right shrink-0">
                <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Member ID
                </span>
                <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-xs font-bold tracking-wide">
                  {profile?.member_id || '—'}
                </span>
              </div>
            </div>

            {/* Card Body */}
            <div className="p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {profile?.profile_image ? (
                <img
                  src={assetUrl(profile.profile_image)}
                  alt={profile.full_name}
                  className="w-24 h-28 rounded-xl object-cover border border-slate-200 shadow-sm shrink-0"
                />
              ) : (
                <div className="w-24 h-28 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center text-3xl font-bold shrink-0">
                  {(profile?.full_name || 'M').charAt(0).toUpperCase()}
                </div>
              )}

              <div className="flex-1 min-w-0 w-full text-center sm:text-left">
                <h3 className="text-lg font-bold text-slate-900 leading-snug truncate">
                  {profile?.full_name || 'Member'}
                </h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5">
                  Community Member
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-x-4 gap-y-2.5 text-left">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Mobile</p>
                    <p className="text-xs font-semibold text-slate-800 mt-0.5 truncate">{profile?.number || '-'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Blood Group</p>
                    <p className="text-xs font-bold text-rose-600 mt-0.5">{profile?.blood_group || '-'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Date of Birth</p>
                    <p className="text-xs font-semibold text-slate-800 mt-0.5">{profile?.dob ? formatDate(profile.dob) : '-'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Location</p>
                    <p className="text-xs font-semibold text-slate-800 mt-0.5 truncate">{locationText}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Active Member
              </span>
              <span className="text-slate-400 font-medium">Official Digital ID Card</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl space-y-6 animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">My Profile</h2>
          <p className="text-sm text-text-secondary mt-0.5">Keep your personal and contact information up to date.</p>
        </div>
        <p className="text-xs text-text-secondary">
          Fields marked with <span className="text-red-500 font-semibold">*</span> are required
        </p>
      </div>

      <form noValidate onSubmit={handleSave} className="space-y-6">
        {/* Profile Header Card */}
        <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {previewImg ? (
              <img src={previewImg} alt="Profile" className="w-20 h-20 rounded-2xl object-cover border border-border ring-4 ring-primary/5 shrink-0" />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-primary/10 text-primary font-bold text-2xl flex items-center justify-center ring-4 ring-primary/5 shrink-0">
                {(profile?.full_name || 'M').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-text truncate">{profile?.full_name || 'Member'}</h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {profile?.member_id && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                    Member ID: {profile.member_id}
                  </span>
                )}
                {profile?.email && (
                  <span className="text-xs text-text-secondary truncate">{profile.email}</span>
                )}
              </div>
            </div>
          </div>

          <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-border bg-surface-secondary hover:bg-border/60 text-xs font-semibold text-text cursor-pointer transition-colors shrink-0">
            <Upload className="w-3.5 h-3.5 text-primary" />
            <span>Change Photo</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
          </label>
        </div>

        {/* Personal Details */}
        <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-5">
          <div className="pb-3 border-b border-border/70">
            <h3 className="text-sm font-bold text-text">Personal Details</h3>
            <p className="text-xs text-text-secondary mt-0.5">Your basic identity and family information.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>
                First Name <span className="text-red-500 ml-0.5">*</span>
              </label>
              <input
                className={errors.first_name ? inputErrCls : inputCls}
                placeholder="Enter first name"
                value={form.first_name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, first_name: e.target.value }))
                  clearError('first_name')
                }}
              />
              {errors.first_name && <p className="mt-1 text-xs text-red-500 font-medium">{errors.first_name}</p>}
            </div>
            <div>
              <label className={labelCls}>Middle Name</label>
              <input className={inputCls} placeholder="Enter middle name" value={form.middle_name} onChange={(e) => setForm((p) => ({ ...p, middle_name: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Last Name</label>
              <input className={inputCls} placeholder="Enter last name" value={form.last_name} onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))} />
            </div>

            <div>
              <label className={labelCls}>Gender</label>
              <select className={inputCls} value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}>
                <option value="">Select</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Date of Birth</label>
              <input type="date" className={inputCls} value={form.dob} onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Blood Group</label>
              <select className={inputCls} value={form.blood_group} onChange={(e) => setForm((p) => ({ ...p, blood_group: e.target.value }))}>
                <option value="">Select</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>

            <div>
              <label className={labelCls}>Marital Status</label>
              <select className={inputCls} value={form.marital_status} onChange={(e) => setForm((p) => ({ ...p, marital_status: e.target.value }))}>
                <option value="">Select</option><option value="Unmarried">Unmarried</option><option value="Married">Married</option><option value="Divorced">Divorced</option><option value="Widowed">Widowed</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Anniversary</label>
              <input type="date" className={inputCls} value={form.anniversary} onChange={(e) => setForm((p) => ({ ...p, anniversary: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Occupation</label>
              <input className={inputCls} placeholder="Enter occupation" value={form.occupation} onChange={(e) => setForm((p) => ({ ...p, occupation: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Contact & Location */}
        <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-5">
          <div className="pb-3 border-b border-border/70">
            <h3 className="text-sm font-bold text-text">Contact &amp; Location</h3>
            <p className="text-xs text-text-secondary mt-0.5">Your phone number and residential address.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>
                Mobile Number <span className="text-red-500 ml-0.5">*</span>
              </label>
              <input
                className={errors.number ? inputErrCls : inputCls}
                placeholder="Enter 10-digit mobile number"
                value={form.number}
                onChange={(e) => {
                  setForm((p) => ({ ...p, number: e.target.value }))
                  clearError('number')
                }}
              />
              {errors.number && <p className="mt-1 text-xs text-red-500 font-medium">{errors.number}</p>}
            </div>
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
                {stateOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>

            <div>
              <label className={labelCls}>City</label>
              <select className={inputCls} value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}>
                <option value="">Select City</option>
                {cityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Village</label>
              <input className={inputCls} placeholder="Enter village" value={form.village} onChange={(e) => setForm((p) => ({ ...p, village: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Pincode</label>
              <input
                className={errors.pincode ? inputErrCls : inputCls}
                maxLength={6}
                placeholder="6-digit pincode"
                value={form.pincode}
                onChange={(e) => {
                  setForm((p) => ({ ...p, pincode: e.target.value }))
                  clearError('pincode')
                }}
              />
              {errors.pincode && <p className="mt-1 text-xs text-red-500 font-medium">{errors.pincode}</p>}
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className={labelCls}>Address</label>
              <input className={inputCls} placeholder="Enter full residential address" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-border/70">
            <Button type="submit" isLoading={saving} disabled={saving} icon={<Save className="w-4 h-4" />}>
              Save Profile
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
