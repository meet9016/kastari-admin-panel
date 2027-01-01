'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { FileSpreadsheet, FileText, Heart, Users } from 'lucide-react'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import api, { assetUrl } from '../../lib/api'
import { MEMBER_PORTAL_ENDPOINTS } from '../../utils/endpoints'
import { toast } from '../../lib/toast'
import useLocationMaster from '../../hooks/useLocationMaster'
import SearchInput from '../../components/common/SearchInput'
import Table from '../../components/common/Table'
import FilterPopover from '../../components/common/FilterPopover'
import ImagePreviewModal from '../../components/common/ImagePreviewModal'
import { logoImg } from '../../assets/kshatriya'

const relKey = (m) => String(m?.relation || '').trim().toLowerCase()
const isSpouseRel = (r) => ['wife', 'husband', 'spouse'].includes(r)
const isGrandParentRel = (r) => ['grandfather', 'grandmother', 'dada', 'dadi', 'nana', 'nani'].includes(r)
const isParentRel = (r) => ['father', 'mother'].includes(r)
const isSiblingRel = (r) => ['brother', 'sister', 'bhabhi', 'brother-in-law', 'sister-in-law'].includes(r)
const isChildRel = (r) => ['son', 'daughter', 'daughter-in-law', 'son-in-law'].includes(r)
const isExtendedRel = (r) => ['nephew', 'niece', 'cousin'].includes(r)
const isGrandChildRel = (r) => ['grandson', 'granddaughter'].includes(r)

function pairByGender(list) {
  const males = []
  const females = []
  const others = []
  list.forEach((m) => {
    const g = String(m.gender || '').toLowerCase()
    const r = relKey(m)
    if (r === 'grandfather' || r === 'father' || r === 'dada' || r === 'nana' || r === 'brother' || r === 'son' || r === 'son-in-law' || r === 'grandson' || g === 'male') {
      males.push(m)
    } else if (r === 'grandmother' || r === 'mother' || r === 'dadi' || r === 'nani' || r === 'wife' || r === 'bhabhi' || r === 'daughter' || r === 'daughter-in-law' || r === 'granddaughter' || g === 'female') {
      females.push(m)
    } else {
      others.push(m)
    }
  })
  return { primary: males, partner: females, others }
}

function FamilyNodeCard({ member, badgeLabel, accentClass = 'bg-primary', onPreview }) {
  if (!member) return null
  const label = badgeLabel || member.relation || 'Member'
  const isSelf = Boolean(member.is_self)
  return (
    <div
      className={`relative w-[196px] sm:w-[210px] rounded-2xl bg-surface border shadow-sm overflow-hidden transition-all hover:shadow-md ${
        isSelf ? 'border-primary ring-2 ring-primary/25' : 'border-border'
      }`}
    >
      <div className={`h-1.5 w-full ${accentClass}`} />
      <div className="p-3.5 flex flex-col items-center text-center gap-2">
        {isSelf && (
          <span className="absolute top-2.5 right-2.5 px-1.5 py-0.5 rounded-md bg-primary text-white text-[9px] font-bold uppercase tracking-wider">
            You
          </span>
        )}
        {member.profile_image ? (
          <button
            type="button"
            onClick={() => onPreview({ url: assetUrl(member.profile_image), title: member.full_name || 'Member Photo' })}
            className="rounded-full cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-primary/40 hover:ring-2 hover:ring-primary/40 transition-all"
            title="Click to preview photo"
          >
            <img
              src={assetUrl(member.profile_image)}
              alt={member.full_name}
              className="w-12 h-12 rounded-full object-cover border border-border"
            />
          </button>
        ) : (
          <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 text-primary font-bold text-base flex items-center justify-center">
            {(member.full_name || 'M').charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 w-full">
          <p className="text-sm font-bold text-text leading-snug truncate" title={member.full_name}>
            {member.full_name || 'Member'}
          </p>
          <span className="inline-flex mt-1 px-2 py-0.5 rounded-full bg-surface-secondary text-text-secondary text-[10px] font-bold">
            {label}
          </span>
        </div>
        <div className="w-full pt-2 border-t border-border/60 flex items-center justify-center gap-2 text-[10px] text-text-secondary">
          <span className="font-semibold text-primary">ID: {member.member_id || '-'}</span>
          {member.city && <span>• {member.city}</span>}
        </div>
      </div>
    </div>
  )
}

function CoupleNode({ primary, spouse, primaryLabel, spouseLabel, accentClass, onPreview }) {
  return (
    <div className="inline-flex items-center justify-center">
      <FamilyNodeCard member={primary} badgeLabel={primaryLabel} accentClass={accentClass} onPreview={onPreview} />
      {spouse && (
        <>
          <div className="relative flex items-center w-8 sm:w-10 shrink-0">
            <div className="w-full h-0.5 bg-rose-300" />
            <span className="absolute left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center">
              <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500" />
            </span>
          </div>
          <FamilyNodeCard member={spouse} badgeLabel={spouseLabel || spouse.relation || 'Spouse'} accentClass="bg-rose-400" onPreview={onPreview} />
        </>
      )}
    </div>
  )
}

function TreeBranch({ items, renderItem }) {
  if (!items || items.length === 0) return null
  return (
    <div className="flex flex-col items-center">
      {/* Vertical stem down from parent */}
      <div className="w-0.5 h-7 bg-slate-300" />
      <div className="flex items-start justify-center">
        {items.map((item, idx) => {
          const isFirst = idx === 0
          const isLast = idx === items.length - 1
          const isOnly = items.length === 1
          return (
            <div key={item.key || idx} className="relative flex flex-col items-center px-3 sm:px-4">
              {/* Horizontal connector bar */}
              {!isOnly && (
                <>
                  {!isFirst && <div className="absolute top-0 left-0 right-1/2 h-0.5 bg-slate-300" />}
                  {!isLast && <div className="absolute top-0 left-1/2 right-0 h-0.5 bg-slate-300" />}
                </>
              )}
              {/* Vertical drop stem to child */}
              <div className="w-0.5 h-7 bg-slate-300" />
              {renderItem(item)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function RecursiveFamilyBranch({ node, onPreview }) {
  const childNodes = node.children || []
  return (
    <div className="flex flex-col items-center">
      <CoupleNode
        primary={node.person}
        spouse={node.spouse}
        primaryLabel={node.label}
        spouseLabel={node.spouse?.relation || 'Spouse'}
        accentClass={node.accentClass}
        onPreview={onPreview}
      />
      {childNodes.length > 0 && (
        <TreeBranch
          items={childNodes}
          renderItem={(child) => <RecursiveFamilyBranch node={child} onPreview={onPreview} />}
        />
      )}
    </div>
  )
}

function buildRecursiveTree(head, members) {
  const byParent = new Map()
  members.forEach((m) => {
    const pid = String(m.parent_member_id || '').trim()
    if (!pid) return
    if (!byParent.has(pid)) byParent.set(pid, [])
    byParent.get(pid).push(m)
  })

  const visited = new Set()
  const buildNode = (person, depth) => {
    const pid = String(person.member_id || person.id)
    if (visited.has(pid)) return null
    visited.add(pid)

    const directChildren = (byParent.get(pid) || []).filter((c) => !visited.has(String(c.member_id || c.id)))
    const spouse = directChildren.find((c) => isSpouseRel(relKey(c))) || null
    if (spouse) visited.add(String(spouse.member_id || spouse.id))

    const rest = directChildren.filter((c) => c !== spouse)
    const accentClass = depth === 0 ? 'bg-primary' : depth === 1 ? 'bg-emerald-500' : 'bg-amber-500'
    const label = depth === 0 ? 'Family Head' : (person.relation && person.relation !== 'Self' ? person.relation : 'Member')

    return {
      key: pid,
      person,
      spouse,
      label,
      accentClass,
      children: rest.map((c) => buildNode(c, depth + 1)).filter(Boolean)
    }
  }

  return buildNode(head, 0)
}

function FamilyTreeView({ head, members = [], onPreview }) {
  if (!head) return null

  // Check if explicit multi-generation relation tags exist (e.g. Grandfather/Grandmother, Father/Mother, Grandson/Granddaughter)
  const hasGenerationalTags = members.some((m) => {
    const r = relKey(m)
    return isGrandParentRel(r) || isParentRel(r) || isGrandChildRel(r)
  })

  // Check if there are nested parent_member_id levels below head
  const headId = String(head.member_id || '')
  const hasNestedParents = members.some((m) => m.parent_member_id && String(m.parent_member_id) !== headId)

  if (!hasGenerationalTags || hasNestedParents) {
    const rootNode = buildRecursiveTree(head, members)
    return (
      <div className="inline-flex flex-col items-center min-w-full py-2 px-4">
        <RecursiveFamilyBranch node={rootNode} onPreview={onPreview} />
      </div>
    )
  }

  // Relation-based generational tree: Dada-Dadi -> Parents -> Head & Spouse / Siblings -> Children & Spouses -> Grandchildren
  const grandParents = members.filter((m) => isGrandParentRel(relKey(m)))
  const parents = members.filter((m) => isParentRel(relKey(m)))
  const headSpouse = members.find((m) => isSpouseRel(relKey(m))) || null
  const siblings = members.filter((m) => isSiblingRel(relKey(m)))
  const children = members.filter((m) => isChildRel(relKey(m)))
  const extended = members.filter((m) => isExtendedRel(relKey(m)))
  const grandChildren = members.filter((m) => isGrandChildRel(relKey(m)))
  const usedIds = new Set([
    ...grandParents, ...parents, ...(headSpouse ? [headSpouse] : []),
    ...siblings, ...children, ...extended, ...grandChildren
  ].map((m) => String(m.id || m.member_id)))
  const others = members.filter((m) => !usedIds.has(String(m.id || m.member_id)))

  const makeRowItems = (list, accentClass) =>
    list.map((m, i) => ({ key: String(m.id || m.member_id || i), person: m, spouse: null, label: m.relation || 'Member', accentClass }))

  const buildGenerationNodes = (list, partnerRels, accentClass) => {
    const primaries = list.filter((m) => !partnerRels.includes(relKey(m)))
    const partners = list.filter((m) => partnerRels.includes(relKey(m)))
    if (primaries.length === 0) return makeRowItems(list, accentClass)
    return primaries.map((p, idx) => ({
      key: String(p.id || p.member_id || idx),
      person: p,
      spouse: partners[idx] || null,
      label: p.relation || 'Member',
      accentClass
    }))
  }

  const levels = []
  if (grandParents.length > 0) {
    const gp = pairByGender(grandParents)
    levels.push({
      title: 'Grandparents (Dada / Dadi)',
      items: [{
        key: 'gp',
        person: gp.primary[0] || grandParents[0],
        spouse: gp.partner[0] || grandParents[1] || null,
        label: (gp.primary[0] || grandParents[0]).relation || 'Grandfather',
        accentClass: 'bg-indigo-500'
      }]
    })
  }
  if (parents.length > 0) {
    const pt = pairByGender(parents)
    levels.push({
      title: 'Parents',
      items: [{
        key: 'pt',
        person: pt.primary[0] || parents[0],
        spouse: pt.partner[0] || parents[1] || null,
        label: (pt.primary[0] || parents[0]).relation || 'Father',
        accentClass: 'bg-violet-500'
      }]
    })
  }

  levels.push({
    title: 'Family Head & Generation',
    items: [
      { key: 'head', person: head, spouse: headSpouse, label: 'Family Head', accentClass: 'bg-primary' },
      ...buildGenerationNodes(siblings, ['bhabhi', 'sister-in-law', 'brother-in-law'], 'bg-sky-500')
    ]
  })

  if (children.length > 0 || extended.length > 0 || others.length > 0) {
    levels.push({
      title: 'Children & Spouses',
      items: [
        ...buildGenerationNodes(children, ['daughter-in-law', 'son-in-law'], 'bg-emerald-500'),
        ...makeRowItems([...extended, ...others], 'bg-teal-500')
      ]
    })
  }

  if (grandChildren.length > 0) {
    levels.push({
      title: 'Grandchildren',
      items: makeRowItems(grandChildren, 'bg-amber-500')
    })
  }

  return (
    <div className="inline-flex flex-col items-center min-w-full py-2 px-4">
      {levels.map((lvl, idx) => (
        <React.Fragment key={lvl.title}>
          {idx > 0 && <div className="w-0.5 h-8 bg-slate-300" />}
          <div className="flex flex-col items-center gap-2">
            <span className="px-3 py-0.5 rounded-full bg-surface border border-border text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              {lvl.title}
            </span>
            <div className="flex flex-wrap items-start justify-center gap-6">
              {lvl.items.map((node) => (
                <CoupleNode
                  key={node.key}
                  primary={node.person}
                  spouse={node.spouse}
                  primaryLabel={node.label}
                  spouseLabel={node.spouse?.relation || 'Spouse'}
                  accentClass={node.accentClass}
                  onPreview={onPreview}
                />
              ))}
            </div>
          </div>
        </React.Fragment>
      ))}
    </div>
  )
}

const inputCls = 'w-full px-3 py-2 rounded-xl border border-border bg-input-bg text-sm text-text outline-none focus:border-primary/60'
const labelCls = 'block text-xs font-semibold text-text-secondary mb-1.5'

export default function MemberDirectoryFamilyTab({ section = 'directory' }) {
  const { cityOptions } = useLocationMaster()

  // Directory
  const [members, setMembers] = useState([])
  const [dirLoading, setDirLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [city, setCity] = useState('')
  const [village, setVillage] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [draftCity, setDraftCity] = useState('')
  const [draftVillage, setDraftVillage] = useState('')
  const [draftBloodGroup, setDraftBloodGroup] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [limit, setLimit] = useState(15)
  const [exporting, setExporting] = useState('')
  const [previewImage, setPreviewImage] = useState({ url: '', title: '' })

  const activeFilterCount = [city, village, bloodGroup].filter(Boolean).length

  const handleToggleFilter = () => {
    if (!filterOpen) {
      setDraftCity(city)
      setDraftVillage(village)
      setDraftBloodGroup(bloodGroup)
    }
    setFilterOpen((prev) => !prev)
  }

  const handleApplyFilters = () => {
    setCity(draftCity)
    setVillage(draftVillage)
    setBloodGroup(draftBloodGroup)
  }

  const handleClearFilters = () => {
    setDraftCity('')
    setDraftVillage('')
    setDraftBloodGroup('')
    setCity('')
    setVillage('')
    setBloodGroup('')
  }

  // Family
  const [family, setFamily] = useState({ head: null, members: [] })
  const [famLoading, setFamLoading] = useState(false)

  const fetchDirectory = useCallback(async () => {
    try {
      setDirLoading(true)
      const res = await api.get(MEMBER_PORTAL_ENDPOINTS.DIRECTORY, {
        params: { search: search || undefined, city: city || undefined, village: village || undefined, blood_group: bloodGroup || undefined }
      })
      setMembers(Array.isArray(res.data?.data) ? res.data.data : [])
    } catch (_) {
      setMembers([])
    } finally {
      setDirLoading(false)
    }
  }, [search, city, village, bloodGroup])

  const fetchFamily = useCallback(async () => {
    try {
      setFamLoading(true)
      const res = await api.get(MEMBER_PORTAL_ENDPOINTS.FAMILY)
      setFamily(res.data?.data || { head: null, members: [], incoming: [], outgoing: [] })
    } catch (_) {
    } finally {
      setFamLoading(false)
    }
  }, [])

  useEffect(() => {
    if (section === 'directory') fetchDirectory()
    else fetchFamily()
  }, [section, fetchDirectory, fetchFamily])

  useEffect(() => {
    setCurrentPage(1)
  }, [search, city, village, bloodGroup])

  const totalPages = Math.max(1, Math.ceil(members.length / limit))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedMembers = useMemo(() => {
    const start = (safePage - 1) * limit
    return members.slice(start, start + limit)
  }, [members, safePage, limit])

  const handleExportExcel = async () => {
    const rows = members
    if (!rows.length) {
      toast.warning('No members available to export')
      return
    }
    setExporting('excel')
    try {
      const workbook = new ExcelJS.Workbook()
      const sheet = workbook.addWorksheet('Member Directory')
      sheet.columns = [
        { header: 'Sr No', key: 'sr', width: 8 },
        { header: 'Member ID', key: 'member_id', width: 14 },
        { header: 'Full Name', key: 'full_name', width: 28 },
        { header: 'Blood Group', key: 'blood_group', width: 14 },
        { header: 'Village', key: 'village', width: 18 },
        { header: 'City', key: 'city', width: 18 },
        { header: 'State', key: 'state', width: 18 },
        { header: 'Occupation', key: 'occupation', width: 22 },
        { header: 'Mobile', key: 'number', width: 16 },
        { header: 'Email', key: 'email', width: 28 }
      ]

      rows.forEach((m, i) => {
        sheet.addRow({
          sr: i + 1,
          member_id: m.member_id || '-',
          full_name: m.full_name || '-',
          blood_group: m.blood_group || '-',
          village: m.village || '-',
          city: m.city || '-',
          state: m.state || '-',
          occupation: m.occupation || '-',
          number: m.number || '-',
          email: m.email || '-'
        })
      })

      const headerRow = sheet.getRow(1)
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF363F4B' } }
      headerRow.alignment = { vertical: 'middle', horizontal: 'left' }
      headerRow.height = 24

      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(blob, `member-directory-${new Date().toISOString().slice(0, 10)}.xlsx`)
      toast.success(`${rows.length} member(s) exported to Excel`)
    } catch (err) {
      toast.error(err?.message || 'Excel export failed')
    } finally {
      setExporting('')
    }
  }

  const handleExportPdf = () => {
    const rows = members
    if (!rows.length) {
      toast.warning('No members available to export')
      return
    }
    setExporting('pdf')
    try {
      const escapeHtml = (val) =>
        String(val ?? '-')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')

      const activeFilters = [
        search ? `Search: ${escapeHtml(search)}` : '',
        city ? `City: ${escapeHtml(city)}` : '',
        village ? `Village: ${escapeHtml(village)}` : '',
        bloodGroup ? `Blood Group: ${escapeHtml(bloodGroup)}` : ''
      ].filter(Boolean).join(' • ')

      const tableRows = rows.map((m, i) => {
        const loc = [m.village, m.city, m.state].filter(Boolean).join(', ') || '-'
        return `
          <tr>
            <td style="text-align:center;">${i + 1}</td>
            <td>${escapeHtml(m.member_id || '-')}</td>
            <td><strong>${escapeHtml(m.full_name || '-')}</strong></td>
            <td style="text-align:center;">${escapeHtml(m.blood_group || '-')}</td>
            <td>${escapeHtml(loc)}</td>
            <td>${escapeHtml(m.occupation || '-')}</td>
            <td>${escapeHtml(m.number || '-')}</td>
            <td>${escapeHtml(m.email || '-')}</td>
          </tr>
        `
      }).join('')

      const printWindow = window.open('', '_blank', 'width=1100,height=750')
      if (!printWindow) {
        toast.error('Please allow pop-ups to download PDF')
        setExporting('')
        return
      }

      const fullLogo = logoImg && !/^https?:|^data:/i.test(logoImg)
        ? `${window.location.origin}${logoImg.startsWith('/') ? '' : '/'}${logoImg}`
        : logoImg

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Member Directory - Shri Surat Kshatriya Samaj Trust</title>
            <style>
              @page { size: A4 landscape; margin: 12mm; }
              body { font-family: Arial, 'Noto Sans', sans-serif; color: #1e293b; margin: 0; padding: 16px; }
              .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #363F4B; padding-bottom: 10px; margin-bottom: 14px; }
              .header-left { display: flex; align-items: center; gap: 12px; }
              .header img { height: 48px; width: auto; object-fit: contain; }
              .title { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0; }
              .subtitle { font-size: 11px; color: #64748b; margin: 2px 0 0; }
              .meta { text-align: right; font-size: 11px; color: #475569; line-height: 1.5; }
              .filters { font-size: 11px; color: #334155; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 10px; margin-bottom: 12px; }
              table { width: 100%; border-collapse: collapse; font-size: 11px; }
              th { background: #363F4B; color: #fff; text-align: left; padding: 7px 8px; font-weight: 700; }
              td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; vertical-align: top; }
              tr:nth-child(even) td { background: #f8fafc; }
              @media print { body { padding: 0; } }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="header-left">
                ${fullLogo ? `<img src="${fullLogo}" alt="Logo" />` : ''}
                <div>
                  <p class="title">Member Directory</p>
                  <p class="subtitle">Shri Surat Kshatriya Samaj Trust</p>
                </div>
              </div>
              <div class="meta">
                <div><strong>Total Members:</strong> ${rows.length}</div>
                <div><strong>Generated:</strong> ${new Date().toLocaleDateString('en-IN')}</div>
              </div>
            </div>
            ${activeFilters ? `<div class="filters"><strong>Filters:</strong> ${activeFilters}</div>` : ''}
            <table>
              <thead>
                <tr>
                  <th style="width:40px;text-align:center;">#</th>
                  <th style="width:75px;">ID</th>
                  <th>Member Name</th>
                  <th style="width:70px;text-align:center;">Blood</th>
                  <th>Location</th>
                  <th>Occupation</th>
                  <th style="width:105px;">Mobile</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
            <script>
              window.onload = function () {
                setTimeout(function () { window.print(); }, 250);
              };
            </script>
          </body>
        </html>
      `)
      printWindow.document.close()
      toast.success(`PDF print preview ready for ${rows.length} member(s)`)
    } catch (err) {
      toast.error(err?.message || 'PDF export failed')
    } finally {
      setExporting('')
    }
  }

  const directoryColumns = useMemo(() => [
    {
      key: 'member_id',
      header: 'Member ID',
      className: 'whitespace-nowrap',
      render: (m) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold">
          {m.member_id || '-'}
        </span>
      )
    },
    {
      key: 'member',
      header: 'Member',
      render: (m) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          {m.profile_image ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setPreviewImage({ url: assetUrl(m.profile_image), title: m.full_name || 'Member Photo' })
              }}
              className="rounded-full shrink-0 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-primary/40 hover:ring-2 hover:ring-primary/40 transition-all"
              title="Click to preview photo"
            >
              <img
                src={assetUrl(m.profile_image)}
                alt={m.full_name}
                className="w-9 h-9 rounded-full object-cover border border-border"
              />
            </button>
          ) : (
            <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 text-primary font-bold text-xs flex items-center justify-center shrink-0">
              {(m.full_name || 'M').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="font-semibold text-text truncate">{m.full_name || '-'}</p>
            {m.gender && <p className="text-[11px] text-text-secondary">{m.gender}</p>}
          </div>
        </div>
      )
    },
    {
      key: 'blood_group',
      header: 'Blood Group',
      align: 'center',
      className: 'whitespace-nowrap',
      render: (m) =>
        m.blood_group ? (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-bold">
            {m.blood_group}
          </span>
        ) : (
          <span className="text-xs text-text-secondary">-</span>
        )
    },
    {
      key: 'location',
      header: 'Location',
      className: 'min-w-[140px]',
      render: (m) => {
        const loc = [m.village, m.city, m.state].filter(Boolean).join(', ')
        return <span className="text-xs text-text-secondary">{loc || '-'}</span>
      }
    },
    {
      key: 'occupation',
      header: 'Occupation',
      render: (m) => <span className="text-xs text-text">{m.occupation || '-'}</span>
    },
    {
      key: 'number',
      header: 'Mobile',
      className: 'whitespace-nowrap',
      render: (m) => <span className="text-xs font-medium text-text-secondary">{m.number || '-'}</span>
    },
    {
      key: 'email',
      header: 'Email',
      className: 'min-w-[180px]',
      render: (m) => <span className="text-xs text-text-secondary break-all">{m.email || '-'}</span>
    }
  ], [])

  if (section === 'family') {
    const totalCount = (family.head ? 1 : 0) + (family.members?.length || 0)
    return (
      <div className="space-y-5 animate-slide-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-text tracking-tight">Family Tree</h2>
            <p className="text-sm text-text-secondary mt-0.5">
              Generation-wise view of your family hierarchy and relationships.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface border border-border text-xs font-bold text-text self-start sm:self-auto">
            <Users className="w-4 h-4 text-primary" />
            <span>Total Members: {totalCount}</span>
          </div>
        </div>

        {/* Visual Hierarchy Canvas */}
        <div className="bg-surface border border-border rounded-2xl p-5 sm:p-8 shadow-sm overflow-x-auto bg-[radial-gradient(rgba(148,163,184,0.28)_1px,transparent_1px)] [background-size:20px_20px]">
          {famLoading ? (
            <div className="py-16 text-center text-sm text-text-secondary">Loading family tree...</div>
          ) : !family.head ? (
            <div className="py-16 text-center text-sm text-text-secondary">No family members linked yet.</div>
          ) : (
            <FamilyTreeView
              head={family.head}
              members={family.members || []}
              onPreview={setPreviewImage}
            />
          )}
        </div>

        <ImagePreviewModal
          isOpen={Boolean(previewImage.url)}
          imageUrl={previewImage.url}
          title={previewImage.title}
          onClose={() => setPreviewImage({ url: '', title: '' })}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Member Directory</h2>
          <p className="text-sm text-text-secondary mt-0.5">Search community members by name, city, village, or blood group.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            wrapperClassName="relative w-full sm:w-72 md:w-80"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, ID..."
          />

          <FilterPopover
            isOpen={filterOpen}
            onToggle={handleToggleFilter}
            onClose={() => setFilterOpen(false)}
            title="Filter Members"
            activeCount={activeFilterCount}
            onClear={handleClearFilters}
            onApply={handleApplyFilters}
            width="w-[260px] sm:w-[280px]"
          >
            <div>
              <label className={labelCls}>City</label>
              <select className={inputCls} value={draftCity} onChange={(e) => setDraftCity(e.target.value)}>
                <option value="">All Cities</option>
                {cityOptions.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Village</label>
              <input className={inputCls} placeholder="Filter by Village..." value={draftVillage} onChange={(e) => setDraftVillage(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Blood Group</label>
              <select className={inputCls} value={draftBloodGroup} onChange={(e) => setDraftBloodGroup(e.target.value)}>
                <option value="">All Blood Groups</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </FilterPopover>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={dirLoading || members.length === 0 || Boolean(exporting)}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>{exporting === 'excel' ? 'Exporting...' : 'Download Excel'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={dirLoading || members.length === 0 || Boolean(exporting)}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>{exporting === 'pdf' ? 'Preparing...' : 'Download PDF'}</span>
          </button>
        </div>
      </div>

      <Table
        columns={directoryColumns}
        data={paginatedMembers}
        loading={dirLoading}
        showSkeleton
        disableMobileCard
        stickyHeader={false}
        selectable={false}
        hasStatusColumn={false}
        className="!min-h-0 sm:!min-h-0 lg:!h-auto"
        emptyState={{
          title: 'No members found',
          description: 'Try changing your search query or filters.'
        }}
        pagination={{
          currentPage: safePage,
          totalPages,
          total: members.length,
          limit,
          loading: dirLoading,
          onPageChange: (next) => {
            setCurrentPage((prev) => (typeof next === 'function' ? next(prev) : next))
          },
          onLimitChange: (newLimit) => {
            setLimit(newLimit)
            setCurrentPage(1)
          }
        }}
      />

      <ImagePreviewModal
        isOpen={Boolean(previewImage.url)}
        imageUrl={previewImage.url}
        title={previewImage.title}
        onClose={() => setPreviewImage({ url: '', title: '' })}
      />
    </div>
  )
}
