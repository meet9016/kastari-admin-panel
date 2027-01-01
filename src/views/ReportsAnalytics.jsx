'use client'

import React, { useEffect, useState } from 'react'
import {
  BarChart3,
  Download,
  Users,
  HeartHandshake,
  Briefcase,
  Heart,
  MessageSquare,
  CalendarCheck,
  Bell,
  RefreshCw,
  IndianRupee
} from 'lucide-react'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import api from '../lib/api'
import { REPORT_ENDPOINTS } from '../utils/endpoints'
import { toast } from '../lib/toast'
import Button from '../components/common/Button'

const COLORS = ['#eaa68b', '#363F4B', '#10b981', '#6366f1', '#f59e0b', '#ef4444', '#0ea5e9', '#8b5cf6']

function SimpleBarChart({ data = [], valueKey = 'count', color = '#eaa68b', formatValue = (v) => v, emptyText = 'No data yet' }) {
  if (!data.length) {
    return <div className="h-full flex items-center justify-center text-xs text-text-secondary">{emptyText}</div>
  }
  const maxVal = Math.max(...data.map((d) => Number(d[valueKey] || 0)), 1)
  return (
    <div className="h-full flex flex-col justify-center gap-2.5 overflow-y-auto pr-1">
      {data.map((item, idx) => {
        const val = Number(item[valueKey] || 0)
        const pct = Math.max(4, Math.round((val / maxVal) * 100))
        return (
          <div key={`${item.name}-${idx}`} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-text truncate pr-2">{item.name}</span>
              <span className="font-bold text-text shrink-0">{formatValue(val)}</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-surface-secondary overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: COLORS[idx % COLORS.length] || color }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function SimpleDonutChart({ data = [], emptyText = 'No data yet' }) {
  const total = data.reduce((sum, d) => sum + Number(d.value || 0), 0)
  if (!data.length || total === 0) {
    return <div className="h-full flex items-center justify-center text-xs text-text-secondary">{emptyText}</div>
  }

  let offset = 0
  const segments = data.map((d, idx) => {
    const val = Number(d.value || 0)
    const pct = (val / total) * 100
    const seg = { ...d, val, pct, color: COLORS[idx % COLORS.length], offset }
    offset += pct
    return seg
  })

  return (
    <div className="h-full flex flex-col sm:flex-row items-center justify-center gap-6">
      <svg viewBox="0 0 36 36" className="w-40 h-40 shrink-0 -rotate-90">
        {segments.map((seg, idx) => (
          <circle
            key={`${seg.name}-${idx}`}
            cx="18"
            cy="18"
            r="14"
            fill="transparent"
            stroke={seg.color}
            strokeWidth="5"
            strokeDasharray={`${(seg.pct / 100) * 87.96} 87.96`}
            strokeDashoffset={`${-(seg.offset / 100) * 87.96}`}
          />
        ))}
        <text x="18" y="19.5" textAnchor="middle" className="fill-text text-[6px] font-bold rotate-90 origin-center">
          {total}
        </text>
      </svg>
      <div className="space-y-2 w-full max-w-[180px]">
        {segments.map((seg, idx) => (
          <div key={`${seg.name}-${idx}`} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
              <span className="text-text font-medium truncate">{seg.name}</span>
            </div>
            <span className="text-text-secondary font-semibold shrink-0">{seg.val} ({Math.round(seg.pct)}%)</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const EXPORT_MODULES = [
  { type: 'members', label: 'Members Directory', desc: 'All member profiles & approval statuses' },
  { type: 'families', label: 'Families List', desc: 'Family heads & household details' },
  { type: 'matrimonial', label: 'Matrimonial Profiles', desc: 'Biodata records & approval status' },
  { type: 'businesses', label: 'Business Listings', desc: 'Community business directory' },
  { type: 'jobs', label: 'Job Listings', desc: 'Posted openings & deadlines' },
  { type: 'donors', label: 'Donors & Receipts', desc: 'Donation ledger & receipt numbers' },
  { type: 'requests', label: 'Community Requests', desc: 'Help, medical & support requests' },
  { type: 'bookings', label: 'Wadi Bookings', desc: 'Hall booking requests & statuses' },
  { type: 'news-events', label: 'News & Events', desc: 'Published articles & announcements' }
]

export default function ReportsAnalytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [exportingType, setExportingType] = useState('')

  const fetchSummary = async () => {
    try {
      setLoading(true)
      const res = await api.get(REPORT_ENDPOINTS.SUMMARY)
      setData(res.data?.data || {})
    } catch (_) {
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSummary()
  }, [])

  const handleExport = async (type, label) => {
    setExportingType(type)
    try {
      const res = await api.get(REPORT_ENDPOINTS.EXPORT(type))
      const { filename, rows } = res.data?.data || {}
      if (!Array.isArray(rows) || rows.length === 0) {
        toast.warning(`No records available to export for ${label}`)
        return
      }

      const workbook = new ExcelJS.Workbook()
      const sheet = workbook.addWorksheet(label.slice(0, 30))
      const headers = Object.keys(rows[0])
      sheet.columns = headers.map((h) => ({ header: h, key: h, width: Math.max(15, h.length + 5) }))
      rows.forEach((row) => sheet.addRow(row))
      sheet.getRow(1).font = { bold: true }

      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(blob, `${filename || type}-${new Date().toISOString().slice(0, 10)}.xlsx`)
      toast.success(`${label} exported successfully!`)
    } catch (err) {
      toast.error(err.message || 'Export failed')
    } finally {
      setExportingType('')
    }
  }

  const kpis = data?.kpis || {}
  const charts = data?.charts || {}

  return (
    <div className="space-y-6 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Reports &amp; Analytics</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Real-time overview of community data with one-click Excel (.xlsx) report exports.
          </p>
        </div>
        <Button variant="outline" onClick={fetchSummary} isLoading={loading} icon={<RefreshCw className="w-4 h-4" />}>
          Refresh Data
        </Button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-primary" /> Members</p>
          <p className="text-2xl font-bold text-text mt-1">{kpis.members?.total ?? 0}</p>
          <p className="text-[11px] text-emerald-600 mt-0.5">{kpis.members?.approved ?? 0} Approved • {kpis.members?.pending ?? 0} Pending</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5"><HeartHandshake className="w-3.5 h-3.5 text-primary" /> Families &amp; Matrimonial</p>
          <p className="text-2xl font-bold text-text mt-1">{kpis.families?.total ?? 0} / {kpis.matrimonial?.total ?? 0}</p>
          <p className="text-[11px] text-text-secondary mt-0.5">{kpis.matrimonial?.approved ?? 0} Approved Biodata</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5 text-primary" /> Business &amp; Jobs</p>
          <p className="text-2xl font-bold text-text mt-1">{kpis.businesses?.total ?? 0} / {kpis.jobs?.total ?? 0}</p>
          <p className="text-[11px] text-text-secondary mt-0.5">{kpis.businesses?.approved ?? 0} Biz • {kpis.jobs?.approved ?? 0} Jobs Approved</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5"><Heart className="w-3.5 h-3.5 text-emerald-600" /> Total Donations</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 flex items-center gap-1">
            <IndianRupee className="w-5 h-5" />
            {Number(kpis.donors?.total_amount || 0).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-text-secondary mt-0.5">{kpis.donors?.total ?? 0} Contributions</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-amber-600" /> Community Requests</p>
          <p className="text-2xl font-bold text-text mt-1">{kpis.requests?.total ?? 0}</p>
          <p className="text-[11px] text-amber-600 mt-0.5">{kpis.requests?.pending ?? 0} Pending • {kpis.requests?.resolved ?? 0} Resolved</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5"><CalendarCheck className="w-3.5 h-3.5 text-sky-600" /> Wadi Bookings</p>
          <p className="text-2xl font-bold text-text mt-1">{kpis.bookings?.total ?? 0}</p>
          <p className="text-[11px] text-text-secondary mt-0.5">{kpis.bookings?.approved ?? 0} Approved • {kpis.bookings?.pending ?? 0} Pending</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5"><BarChart3 className="w-3.5 h-3.5 text-indigo-600" /> News &amp; Committee</p>
          <p className="text-2xl font-bold text-text mt-1">{kpis.newsEvents?.total ?? 0} / {kpis.committee?.total ?? 0}</p>
          <p className="text-[11px] text-text-secondary mt-0.5">Published / Active</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5"><Bell className="w-3.5 h-3.5 text-rose-500" /> Notifications Sent</p>
          <p className="text-2xl font-bold text-text mt-1">{kpis.notifications?.sent ?? 0}</p>
          <p className="text-[11px] text-text-secondary mt-0.5">Broadcasts delivered</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <h3 className="text-sm font-bold text-text mb-4">Donations by Purpose (INR)</h3>
          <div className="h-64">
            <SimpleBarChart
              data={charts.donationsByPurpose || []}
              valueKey="amount"
              color="#eaa68b"
              formatValue={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
              emptyText="No donation data yet"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <h3 className="text-sm font-bold text-text mb-4">Members by Gender</h3>
          <div className="h-64">
            <SimpleDonutChart data={charts.membersByGender || []} emptyText="No member data yet" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <h3 className="text-sm font-bold text-text mb-4">Community Requests by Type</h3>
          <div className="h-64">
            <SimpleBarChart
              data={charts.requestsByType || []}
              valueKey="count"
              color="#6366f1"
              emptyText="No community requests yet"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <h3 className="text-sm font-bold text-text mb-4">Businesses by Category</h3>
          <div className="h-64">
            <SimpleBarChart
              data={charts.businessesByCategory || []}
              valueKey="count"
              color="#10b981"
              emptyText="No business listings yet"
            />
          </div>
        </div>
      </div>

      {/* Export Center */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-bold text-text">Export Reports (.xlsx)</h3>
          <p className="text-xs text-text-secondary mt-0.5">Download formatted Excel spreadsheets for committee meetings and audits.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {EXPORT_MODULES.map((m) => (
            <div key={m.type} className="rounded-xl border border-border bg-surface-secondary/30 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text truncate">{m.label}</p>
                <p className="text-[11px] text-text-secondary truncate">{m.desc}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                isLoading={exportingType === m.type}
                disabled={exportingType === m.type}
                onClick={() => handleExport(m.type, m.label)}
                icon={<Download className="w-3.5 h-3.5" />}
              >
                Export
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
