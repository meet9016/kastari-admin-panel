'use client'

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { FileSpreadsheet, FileText, Heart, Users, ChevronRight, ChevronDown, Crown, ZoomIn, ZoomOut, RotateCcw, Plus, AlertCircle, UserPlus, Edit2, Trash2 } from 'lucide-react'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import api, { assetUrl } from '../../lib/api'
import { MEMBER_PORTAL_ENDPOINTS } from '../../utils/endpoints'
import { toast } from '../../lib/toast'
import { confirm } from '../../lib/confirm'
import { buildMemberTree, flattenMemberTree } from '../../utils/memberTree'
import useLocationMaster from '../../hooks/useLocationMaster'
import SearchInput from '../../components/common/SearchInput'
import Table from '../../components/common/Table'
import FilterPopover from '../../components/common/FilterPopover'
import ImagePreviewModal from '../../components/common/ImagePreviewModal'
import Modal from '../../components/Modal'
import Button from '../../components/common/Button'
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

const MEDALLION_STYLES = {
  'bg-primary': {
    ring: 'from-[#000046] via-[#2c3a7d] to-[#000046]',
    initials: 'bg-[#000046]/8 text-[#000046]',
    pill: 'bg-[#000046] text-white',
    topBar: 'bg-[#000046]',
    cardBorder: 'border-[#c9cfe3]'
  },
  'bg-rose-400': {
    ring: 'from-rose-400 via-[#eaa68b] to-rose-300',
    initials: 'bg-rose-50 text-rose-700',
    pill: 'bg-rose-500 text-white',
    topBar: 'bg-rose-400',
    cardBorder: 'border-rose-200/80'
  },
  'bg-emerald-500': {
    ring: 'from-emerald-600 via-green-500 to-teal-500',
    initials: 'bg-emerald-50 text-emerald-700',
    pill: 'bg-emerald-600 text-white',
    topBar: 'bg-emerald-500',
    cardBorder: 'border-emerald-200/80'
  },
  'bg-sky-500': {
    ring: 'from-sky-500 via-cyan-400 to-sky-400',
    initials: 'bg-sky-50 text-sky-700',
    pill: 'bg-sky-600 text-white',
    topBar: 'bg-sky-500',
    cardBorder: 'border-sky-200/80'
  },
  'bg-indigo-500': {
    ring: 'from-amber-700 via-yellow-600 to-amber-600',
    initials: 'bg-amber-50 text-amber-800',
    pill: 'bg-amber-700 text-white',
    topBar: 'bg-amber-700',
    cardBorder: 'border-amber-200/90'
  },
  'bg-violet-500': {
    ring: 'from-[#6d597a] via-[#9078a0] to-[#6d597a]',
    initials: 'bg-purple-50 text-purple-800',
    pill: 'bg-[#6d597a] text-white',
    topBar: 'bg-[#6d597a]',
    cardBorder: 'border-purple-200/80'
  },
  'bg-amber-500': {
    ring: 'from-[#b68d40] via-[#d6b267] to-[#b68d40]',
    initials: 'bg-amber-50 text-amber-800',
    pill: 'bg-[#a47e34] text-white',
    topBar: 'bg-[#b68d40]',
    cardBorder: 'border-amber-200/90'
  },
  'bg-teal-500': {
    ring: 'from-teal-600 via-emerald-500 to-teal-500',
    initials: 'bg-teal-50 text-teal-700',
    pill: 'bg-teal-600 text-white',
    topBar: 'bg-teal-500',
    cardBorder: 'border-teal-200/80'
  }
}

function LeafSvgIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 21V9M12 9C12 5 15.5 3 20 3C20 7.5 18 11 14 11C13.2 11 12.6 10.9 12 10.7M12 13C12 9.5 8.5 7 4 7C4 11 6 14.5 10 14.5C10.8 14.5 11.4 14.4 12 14.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function FamilyNodeCard({ member, badgeLabel, accentClass = 'bg-primary', onPreview }) {
  if (!member) return null
  const label = badgeLabel || member.relation || 'Member'
  const isSelf = Boolean(member.is_self)
  const isHead = accentClass === 'bg-primary'
  const style = MEDALLION_STYLES[accentClass] || MEDALLION_STYLES['bg-primary']
  const initials = (member.full_name || 'M')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('')

  return (
    <div
      className={`group relative w-[142px] sm:w-[156px] rounded-2xl bg-white border ${isSelf ? 'border-[#000046] ring-2 ring-[#000046]/20' : style.cardBorder
        } shadow-[0_3px_12px_rgba(30,41,59,0.06)] hover:shadow-[0_6px_18px_rgba(30,41,59,0.12)] transition-all duration-200 hover:-translate-y-0.5 overflow-hidden select-none`}
    >
      <div className={`h-1 w-full ${style.topBar}`} />

      {isSelf && (
        <span className="absolute top-2 right-2 px-1.5 py-0.2 rounded-full bg-[#eaa68b] text-white text-[8px] font-bold uppercase tracking-wide shadow-2xs">
          You
        </span>
      )}

      <div className="px-2.5 pt-2.5 pb-2.5 flex flex-col items-center text-center">
        {isHead && (
          <Crown className="w-3.5 h-3.5 fill-[#eaa68b] text-[#b46444] mb-0.5" />
        )}

        <div className={`p-[2px] rounded-full bg-gradient-to-br ${style.ring} shadow-xs`}>
          <div className="p-[1.5px] rounded-full bg-white">
            {member.profile_image ? (
              <button
                type="button"
                onClick={() => onPreview({ url: assetUrl(member.profile_image), title: member.full_name || 'Member Photo' })}
                className={`block rounded-full overflow-hidden cursor-zoom-in focus:outline-none ${isHead ? 'w-12 h-12' : 'w-11 h-11'
                  }`}
                title="Click to preview photo"
              >
                <img
                  src={assetUrl(member.profile_image)}
                  alt={member.full_name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            ) : (
              <div
                className={`${isHead ? 'w-12 h-12 text-xs' : 'w-11 h-11 text-[11px]'} rounded-full ${style.initials} font-bold flex items-center justify-center`}
              >
                {initials || 'M'}
              </div>
            )}
          </div>
        </div>

        <span
          className={`-mt-2 relative z-10 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide shadow-2xs whitespace-nowrap ${style.pill}`}
        >
          {label}
        </span>

        <p
          className="mt-1.5 text-[11.5px] font-bold text-slate-800 leading-tight line-clamp-2 w-full"
          title={member.full_name}
        >
          {member.full_name || 'Member'}
        </p>

        <p className="mt-1 text-[9.5px] font-medium text-slate-500 truncate w-full tabular-nums">
          ID #{member.member_id || '-'}{member.city ? ` • ${member.city}` : ''}
        </p>
      </div>
    </div>
  )
}

function CoupleNode({ primary, spouse, primaryLabel, spouseLabel, accentClass, onPreview }) {
  if (!spouse) {
    return (
      <div data-node-head className="inline-flex items-stretch justify-center shrink-0">
        <FamilyNodeCard member={primary} badgeLabel={primaryLabel} accentClass={accentClass} onPreview={onPreview} />
      </div>
    )
  }

  return (
    <div data-node-head className="inline-flex items-center justify-center shrink-0 p-1.5 rounded-[20px] bg-[#fbf6ee]/90 border border-[#e6d7c1] shadow-[0_2px_10px_rgba(156,122,84,0.08)]">
      <FamilyNodeCard member={primary} badgeLabel={primaryLabel} accentClass={accentClass} onPreview={onPreview} />
      <div className="relative flex items-center justify-center w-6 sm:w-7 shrink-0">
        <div className="w-full h-[1.5px] bg-[#d9b394]" />
        <span className="absolute w-5 h-5 rounded-full bg-white border border-rose-200 shadow-2xs flex items-center justify-center">
          <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-400" />
        </span>
      </div>
      <FamilyNodeCard member={spouse} badgeLabel={spouseLabel || spouse.relation || 'Spouse'} accentClass="bg-rose-400" onPreview={onPreview} />
    </div>
  )
}

function getRelativeCenterX(target, ancestor) {
  let x = target.offsetWidth / 2
  let el = target
  while (el && el !== ancestor) {
    x += el.offsetLeft
    el = el.offsetParent
  }
  return x
}

function CurvedAmboConnectors({ rowRef, itemCount, depth = 0, height = 48 }) {
  const [geom, setGeom] = useState({ width: 0, points: [] })

  useLayoutEffect(() => {
    const el = rowRef.current
    if (!el) return undefined

    const measure = () => {
      const width = el.offsetWidth
      const children = Array.from(el.children)
      const pts = children.map((child) => {
        const headEl = child.querySelector?.('[data-node-head]') || child
        return getRelativeCenterX(headEl, el)
      })
      setGeom((prev) => {
        if (prev.width === width && prev.points.length === pts.length && prev.points.every((p, i) => Math.abs(p - pts[i]) < 0.5)) {
          return prev
        }
        return { width, points: pts }
      })
    }

    measure()
    const raf = typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame(measure) : null
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    if (ro) ro.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [rowRef, itemCount])

  if (!geom.width || geom.points.length === 0) {
    return (
      <div className="w-full flex justify-center" style={{ height }}>
        <div className="w-[2px] h-full bg-[#8c6d46]/70" />
      </div>
    )
  }

  const rootX = geom.width / 2
  const branchColor = depth === 0 ? '#8c6d46' : depth === 1 ? '#6e8c68' : '#7ea186'
  const strokeW = depth === 0 ? 2.5 : depth === 1 ? 2.1 : 1.8

  return (
    <svg
      width={geom.width}
      height={height}
      viewBox={`0 0 ${geom.width} ${height}`}
      className="block pointer-events-none select-none shrink-0"
      aria-hidden="true"
    >
      {/* Top anchor dot touching parent card */}
      <circle cx={rootX} cy={0} r={3.5} fill={branchColor} />
      {geom.points.map((x, idx) => {
        const isStraight = Math.abs(x - rootX) < 1.5
        const d = isStraight
          ? `M ${rootX} 0 L ${x} ${height}`
          : `M ${rootX} 0 C ${rootX} ${height * 0.55}, ${x} ${height * 0.42}, ${x} ${height}`
        return (
          <g key={idx}>
            <path
              d={d}
              fill="none"
              stroke={branchColor}
              strokeWidth={strokeW}
              strokeLinecap="round"
            />
            {/* Bottom anchor dot touching child card top border */}
            <circle cx={x} cy={height} r={3} fill="#4d7c58" />
            {!isStraight && (
              <ellipse
                cx={x < rootX ? (rootX + x) / 2 - 2 : (rootX + x) / 2 + 2}
                cy={height * 0.48}
                rx={4}
                ry={2}
                fill="#76a374"
                opacity={0.7}
                transform={`rotate(${x < rootX ? -24 : 24} ${x < rootX ? (rootX + x) / 2 - 2 : (rootX + x) / 2 + 2} ${height * 0.48})`}
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}

function TreeBranch({ items, renderItem, depth = 0 }) {
  const rowRef = useRef(null)
  if (!items || items.length === 0) return null
  return (
    <div className="flex flex-col items-center">
      <CurvedAmboConnectors rowRef={rowRef} itemCount={items.length} depth={depth} height={46} />
      <div ref={rowRef} className="flex items-start justify-center gap-4 sm:gap-5">
        {items.map((item, idx) => (
          <div key={item.key || idx} className="flex flex-col items-center shrink-0">
            {renderItem(item)}
          </div>
        ))}
      </div>
    </div>
  )
}

function RecursiveFamilyBranch({ node, onPreview, depth = 0 }) {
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
          depth={depth}
          renderItem={(child) => <RecursiveFamilyBranch node={child} onPreview={onPreview} depth={depth + 1} />}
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

function AmboGenerationLevel({ level, index, onPreview }) {
  const rowRef = useRef(null)
  return (
    <div className="flex flex-col items-center w-full">
      {index > 0 && (
        <div className="relative flex flex-col items-center justify-center w-full">
          <CurvedAmboConnectors rowRef={rowRef} itemCount={level.items.length} depth={index - 1} height={60} />
          <span className="absolute top-[6px] z-10 px-2.5 py-0.5 rounded-full bg-[#f6f0e6] border border-[#dfd2be] text-[9px] font-bold uppercase tracking-wider text-[#6e5638] shadow-2xs whitespace-nowrap">
            {level.title}
          </span>
        </div>
      )}
      {index === 0 && (
        <span className="mb-1.5 px-2.5 py-0.5 rounded-full bg-[#f6f0e6] border border-[#dfd2be] text-[9px] font-bold uppercase tracking-wider text-[#6e5638]">
          {level.title}
        </span>
      )}
      <div ref={rowRef} className="relative flex items-start justify-center gap-4 sm:gap-5">
        {level.items.map((node) => (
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
  )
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
    <div className="inline-flex flex-col items-center min-w-full py-1 px-2">
      {levels.map((lvl, idx) => (
        <AmboGenerationLevel key={lvl.title} level={lvl} index={idx} onPreview={onPreview} />
      ))}
    </div>
  )
}

const inputCls = 'w-full px-3 py-2 rounded-xl border border-border bg-input-bg text-sm text-text outline-none focus:border-primary/60'
const labelCls = 'block text-xs font-semibold text-text-secondary mb-1.5'

const RELATION_OPTIONS = [
  'Wife',
  'Husband',
  'Son',
  'Daughter',
  'Father',
  'Mother',
  'Brother',
  'Sister',
  'Grandfather',
  'Grandmother',
  'Grandson',
  'Granddaughter',
  'Daughter-in-law',
  'Son-in-law',
  'Bhabhi',
  'Other'
]

const emptyNewMember = {
  first_name: '',
  middle_name: '',
  last_name: '',
  number: '',
  email: '',
  relation: 'Son',
  gender: 'Male',
  dob: '',
  blood_group: '',
  marital_status: 'Unmarried',
  occupation: '',
  country: '',
  state: '',
  city: '',
  village: '',
  pincode: '',
  address: '',
  profile_image: null
}

export default function MemberDirectoryFamilyTab({ section = 'directory' }) {
  const { countryOptions, getStateOptions, getCityOptions, cityOptions } = useLocationMaster()

  // Directory
  const [directoryTab, setDirectoryTab] = useState('mine') // 'other' | 'mine'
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
  const [expandedHeads, setExpandedHeads] = useState(() => new Set())

  // Add / Edit Member Modal (under logged-in member)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editingMemberId, setEditingMemberId] = useState('')
  const [editingMemberIsSelf, setEditingMemberIsSelf] = useState(false)
  const [existingMemberImg, setExistingMemberImg] = useState('')
  const [removeMemberImg, setRemoveMemberImg] = useState(false)
  const [newMember, setNewMember] = useState(emptyNewMember)
  const [newMemberErrors, setNewMemberErrors] = useState({})
  const [addingMember, setAddingMember] = useState(false)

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
  const [treeZoom, setTreeZoom] = useState(1)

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
  }, [directoryTab, search, city, village, bloodGroup])

  const myMembers = useMemo(() => members.filter((m) => m.is_my_member), [members])
  const activeMembers = directoryTab === 'mine' ? myMembers : members

  const memberTree = useMemo(() => buildMemberTree(activeMembers), [activeMembers])

  const handleOpenAddMember = () => {
    setEditingMemberId('')
    setEditingMemberIsSelf(false)
    setExistingMemberImg('')
    setRemoveMemberImg(false)
    setNewMember(emptyNewMember)
    setNewMemberErrors({})
    setAddModalOpen(true)
  }

  const handleOpenEditMember = useCallback((m) => {
    const parts = String(m.full_name || '').trim().split(/\s+/).filter(Boolean)
    const fallbackFirst = m.first_name || parts[0] || ''
    const fallbackMiddle = m.middle_name || (parts.length > 2 ? parts.slice(1, -1).join(' ') : '')
    const fallbackLast = m.last_name || (parts.length >= 2 ? parts[parts.length - 1] : '')
    setEditingMemberId(m.id)
    setEditingMemberIsSelf(Boolean(m.is_self))
    setExistingMemberImg(m.profile_image || '')
    setRemoveMemberImg(false)
    setNewMember({
      first_name: fallbackFirst,
      middle_name: fallbackMiddle,
      last_name: fallbackLast,
      number: m.number || '',
      email: m.email || '',
      relation: m.relation || 'Son',
      gender: m.gender || 'Male',
      dob: m.dob ? new Date(m.dob).toISOString().slice(0, 10) : '',
      blood_group: m.blood_group || '',
      marital_status: m.marital_status || 'Unmarried',
      occupation: m.occupation || '',
      country: m.country || '',
      state: m.state || '',
      city: m.city || '',
      village: m.village || '',
      pincode: m.pincode || '',
      address: m.address || '',
      profile_image: null
    })
    setNewMemberErrors({})
    setAddModalOpen(true)
  }, [])

  const handleDeleteMember = useCallback(async (m) => {
    if (!await confirm(`Delete member "${m.full_name}" (ID: ${m.member_id || '-'})?`)) return
    try {
      await api.delete(MEMBER_PORTAL_ENDPOINTS.DIRECTORY_MEMBER_BY_ID(m.id))
      toast.success('Member deleted successfully!')
      await fetchDirectory()
    } catch (_) { }
  }, [fetchDirectory])

  const handleAddMemberSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    const fn = newMember.first_name.trim()
    const num = newMember.number.replace(/\s+/g, '').trim()
    const em = newMember.email.trim()

    if (!fn) errs.first_name = 'First name is required.'
    if (!num) errs.number = 'Mobile number is required.'
    else if (!/^\+?\d{10,15}$/.test(num)) errs.number = 'Enter a valid 10-digit mobile number.'
    if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) errs.email = 'Enter a valid email address.'
    if (!editingMemberIsSelf && !newMember.relation) errs.relation = 'Relation is required.'
    if (newMember.pincode && !/^\d{6}$/.test(newMember.pincode.trim())) errs.pincode = 'Pincode must be 6 digits.'

    if (Object.keys(errs).length > 0) {
      setNewMemberErrors(errs)
      return
    }

    setAddingMember(true)
    setNewMemberErrors({})
    try {
      const fd = new FormData()
      Object.entries(newMember).forEach(([k, v]) => {
        if (k === 'profile_image') {
          if (v instanceof File) fd.append('profile_image', v)
        } else if (editingMemberId || (v !== undefined && v !== null && String(v).trim() !== '')) {
          fd.append(k, String(v ?? '').trim())
        }
      })
      if (editingMemberId && removeMemberImg) {
        fd.append('remove_image', 'true')
      }

      if (editingMemberId) {
        const res = await api.put(MEMBER_PORTAL_ENDPOINTS.DIRECTORY_MEMBER_BY_ID(editingMemberId), fd)
        toast.success(res.data?.message || 'Member updated successfully!')
      } else {
        const res = await api.post(MEMBER_PORTAL_ENDPOINTS.DIRECTORY_ADD_MEMBER, fd)
        toast.success(res.data?.message || 'Member added under your account!')
        setDirectoryTab('mine')
        setCurrentPage(1)
      }
      setAddModalOpen(false)
      setEditingMemberId('')
      setEditingMemberIsSelf(false)
      setExistingMemberImg('')
      setRemoveMemberImg(false)
      setNewMember(emptyNewMember)
      await fetchDirectory()
    } catch (_) {
    } finally {
      setAddingMember(false)
    }
  }

  const toggleExpandHead = useCallback((key) => {
    setExpandedHeads((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const totalPages = Math.max(1, Math.ceil(memberTree.totalRoots / limit))
  const safePage = Math.min(currentPage, totalPages)

  // Auto-expand family head(s) on My Members tab so Edit & Delete actions on sub-members are immediately visible
  useEffect(() => {
    if (directoryTab === 'mine' && memberTree.headIdsWithChildren.length > 0) {
      setExpandedHeads((prev) => {
        const next = new Set(prev)
        let changed = false
        memberTree.headIdsWithChildren.forEach((id) => {
          if (!next.has(id)) {
            next.add(id)
            changed = true
          }
        })
        return changed ? next : prev
      })
    }
  }, [directoryTab, memberTree.headIdsWithChildren])

  const paginatedMembers = useMemo(() => {
    const start = (safePage - 1) * limit
    const pageRoots = memberTree.roots.slice(start, start + limit)
    return flattenMemberTree(pageRoots, expandedHeads, Boolean(search.trim()))
  }, [memberTree.roots, safePage, limit, expandedHeads, search])

  const handleExportExcel = async () => {
    const rows = activeMembers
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
    const rows = activeMembers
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
      render: (m) => {
        const depth = m._depth || 0
        return (
          <div className="flex items-center gap-1.5">
            {depth > 0 && (
              <div className="flex items-center h-8 shrink-0" aria-hidden="true">
                {(m._branchGuides || []).map((drawLine, idx) => (
                  <span key={idx} className="relative inline-block w-5 h-full">
                    {drawLine && <span className="absolute left-2 top-0 bottom-0 w-px bg-slate-300" />}
                  </span>
                ))}
                <span className="relative inline-block w-5 h-full">
                  <span className={`absolute left-2 top-0 ${m._isLastChild ? 'h-1/2' : 'bottom-0'} w-px bg-slate-300`} />
                  <span className="absolute left-2 top-1/2 w-3 h-px bg-slate-300" />
                </span>
              </div>
            )}
            {m._hasChildren ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  toggleExpandHead(m._treeKey)
                }}
                className="w-6 h-6 rounded-lg border border-border bg-card hover:bg-primary/10 hover:border-primary/40 hover:text-primary flex items-center justify-center text-text-secondary transition-colors cursor-pointer shrink-0"
                title={m._isExpanded ? 'Collapse family members' : 'Expand family members'}
              >
                {m._isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            ) : (
              depth === 0 && <span className="w-6 h-6 inline-block shrink-0" />
            )}
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${depth === 0 ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-600'
              }`}>
              {m.member_id || '-'}
            </span>
          </div>
        )
      }
    },
    {
      key: 'member',
      header: 'Member',
      render: (m) => {
        const depth = m._depth || 0
        return (
          <div className="flex items-center gap-3 min-w-[220px]">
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
                  className={`${depth === 0 ? 'w-9 h-9' : 'w-8 h-8'} rounded-full object-cover border border-border`}
                />
              </button>
            ) : (
              <div className={`${depth === 0 ? 'w-9 h-9 text-xs bg-primary/10 text-primary border-primary/20' : 'w-8 h-8 text-[11px] bg-slate-100 text-slate-600 border-slate-200'} rounded-full border font-bold flex items-center justify-center shrink-0`}>
                {(m.full_name || 'M').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <p className={`${depth === 0 ? 'font-bold text-text' : 'font-semibold text-text/90 text-[13px]'} truncate`}>
                  {m.full_name || '-'}
                </p>
                {m._hasChildren && depth === 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 border border-sky-500/20 text-[10px] font-bold whitespace-nowrap">
                    Head • {m._totalDescendants} Member{m._totalDescendants > 1 ? 's' : ''}
                  </span>
                )}
                {depth > 0 && m.relation && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 text-[10px] font-bold whitespace-nowrap">
                    {m.relation}
                  </span>
                )}
              </div>
              {m.gender && <p className="text-[11px] text-text-secondary">{m.gender}</p>}
            </div>
          </div>
        )
      }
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
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      className: 'whitespace-nowrap',
      render: (m) => {
        if (!m.can_edit && !m.can_delete) {
          return <span className="text-xs text-text-secondary">-</span>
        }
        return (
          <div className="flex items-center justify-center gap-1.5">
            {m.can_edit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleOpenEditMember(m)
                }}
                className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl transition-all cursor-pointer"
                title="Edit Member"
                aria-label="Edit Member"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
            {m.can_delete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleDeleteMember(m)
                }}
                className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all cursor-pointer"
                title="Delete Member"
                aria-label="Delete Member"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )
      }
    }
  ], [toggleExpandHead, handleOpenEditMember, handleDeleteMember])

  if (section === 'family') {
    const totalCount = (family.head ? 1 : 0) + (family.members?.length || 0)
    const zoomPct = Math.round(treeZoom * 100)
    return (
      <div className="space-y-4 animate-slide-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#c77d5f]">
              Family Lineage
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#000046] tracking-tight">
              Family Tree
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {/* Professional High-Contrast Zoom Toolbar */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-[#c9cfe3] shadow-sm">
              <button
                type="button"
                disabled={treeZoom <= 0.5}
                onClick={() => setTreeZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#000046] bg-[#000046]/5 hover:bg-[#000046]/12 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Zoom Out (-10%)"
                aria-label="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setTreeZoom(1)}
                className="min-w-[54px] h-8 px-2.5 rounded-lg text-xs font-bold text-[#000046] hover:bg-slate-100 tabular-nums cursor-pointer transition-colors"
                title="Click to reset zoom to 100%"
              >
                {zoomPct}%
              </button>

              <button
                type="button"
                disabled={treeZoom >= 1.5}
                onClick={() => setTreeZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#000046] bg-[#000046]/5 hover:bg-[#000046]/12 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Zoom In (+10%)"
                aria-label="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <div className="w-px h-5 bg-slate-200 mx-0.5" />

              <button
                type="button"
                onClick={() => setTreeZoom(zoomPct === 75 ? 1 : 0.75)}
                className={`h-8 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${zoomPct === 75
                  ? 'bg-[#000046] text-white'
                  : 'text-[#000046] hover:bg-[#000046]/10'
                  }`}
                title="Toggle Fit View (75%)"
              >
                Fit
              </button>

              <button
                type="button"
                disabled={zoomPct === 100}
                onClick={() => setTreeZoom(1)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#000046] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Reset Zoom (100%)"
                aria-label="Reset Zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#000046] text-white text-xs font-bold shadow-sm">
              <Users className="w-4 h-4 text-[#eaa68b]" />
              <span>{totalCount} Member{totalCount === 1 ? '' : 's'}</span>
            </div>
          </div>
        </div>

        {/* Authentic Parivar no Ambo Canvas */}
        <div className="relative rounded-2xl border border-[#dfd2be] bg-gradient-to-b from-[#fbf7ef] via-[#fffefb] to-[#f1f6f1] shadow-sm overflow-hidden">
          {/* Subtle decorative corner botanical leaves */}
          <svg
            viewBox="0 0 180 140"
            fill="none"
            className="pointer-events-none absolute top-0 left-0 w-32 sm:w-40 text-[#5c7c5c] opacity-[0.07]"
            aria-hidden="true"
          >
            <path d="M-10 10 C30 25, 65 55, 110 120" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="32" cy="24" rx="18" ry="8" fill="currentColor" transform="rotate(-18 32 24)" />
            <ellipse cx="56" cy="54" rx="20" ry="9" fill="currentColor" transform="rotate(-35 56 54)" />
            <ellipse cx="26" cy="58" rx="18" ry="8" fill="currentColor" transform="rotate(30 26 58)" />
            <ellipse cx="86" cy="86" rx="18" ry="8" fill="currentColor" transform="rotate(-25 86 86)" />
          </svg>
          <svg
            viewBox="0 0 180 140"
            fill="none"
            className="pointer-events-none absolute top-0 right-0 w-32 sm:w-40 text-[#5c7c5c] opacity-[0.07] -scale-x-100"
            aria-hidden="true"
          >
            <path d="M-10 10 C30 25, 65 55, 110 120" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="32" cy="24" rx="18" ry="8" fill="currentColor" transform="rotate(-18 32 24)" />
            <ellipse cx="56" cy="54" rx="20" ry="9" fill="currentColor" transform="rotate(-35 56 54)" />
            <ellipse cx="26" cy="58" rx="18" ry="8" fill="currentColor" transform="rotate(30 26 58)" />
            <ellipse cx="86" cy="86" rx="18" ry="8" fill="currentColor" transform="rotate(-25 86 86)" />
          </svg>

          {/* Heritage Crest Bar */}
          <div className="relative px-4 py-3 border-b border-[#e8dcc8] bg-white/75 backdrop-blur-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#e9f2e9] border border-[#c8dcc8] text-[#3d6b47] flex items-center justify-center shrink-0">
                <LeafSvgIcon className="w-4 h-4" />
              </span>
              <div>
                <p className="text-xs sm:text-sm font-bold text-[#000046] leading-tight">
                  {family.head?.full_name ? `${family.head.full_name} Parivar` : 'Parivar no Ambo'}
                </p>
                <p className="text-[10px] font-medium text-[#7a6345]">
                  Family Tree Chart (Parivar no Ambo)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#000046]" />Head</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-400" />Spouse</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />Children</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#b68d40]" />Grandchildren</span>
            </div>
          </div>

          <div className="relative p-5 sm:p-8 overflow-x-auto">
            {famLoading ? (
              <div className="py-14 text-center text-sm text-slate-500">Loading family tree...</div>
            ) : !family.head ? (
              <div className="py-14 text-center text-sm text-slate-500">No family members linked yet.</div>
            ) : (
              <div
                className="inline-flex min-w-full justify-center"
                style={{ zoom: treeZoom }}
              >
                <FamilyTreeView
                  head={family.head}
                  members={family.members || []}
                  onPreview={setPreviewImage}
                />
              </div>
            )}
          </div>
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Member Directory</h2>
          <p className="text-sm text-text-secondary mt-0.5">Search community members or manage members under your own account.</p>
        </div>

        {/* Two Tabs: All Members | My Members */}
        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-surface-secondary/70 border border-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setDirectoryTab('all')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${directoryTab === 'all'
              ? 'bg-primary text-white shadow-sm'
              : 'text-text-secondary hover:text-text'
              }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>All Members ({members.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setDirectoryTab('mine')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${directoryTab === 'mine'
              ? 'bg-primary text-white shadow-sm'
              : 'text-text-secondary hover:text-text'
              }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>My Members ({myMembers.length})</span>
          </button>
        </div>
      </div>

      {/* Single-Line Toolbar: Search + Filter + Expand + Add Member + Excel + PDF */}
      <div className="flex flex-wrap lg:flex-nowrap items-center gap-2">
        <SearchInput
          wrapperClassName="relative flex-1 min-w-[200px]"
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
          onClick={handleOpenAddMember}
          className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm hover:shadow-md transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Add Member</span>
        </button>

        <button
          type="button"
          onClick={handleExportExcel}
          disabled={dirLoading || activeMembers.length === 0 || Boolean(exporting)}
          className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
        >
          <FileSpreadsheet className="w-4 h-4 shrink-0" />
          <span>{exporting === 'excel' ? 'Exporting...' : 'Download Excel'}</span>
        </button>

        <button
          type="button"
          onClick={handleExportPdf}
          disabled={dirLoading || activeMembers.length === 0 || Boolean(exporting)}
          className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>{exporting === 'pdf' ? 'Preparing...' : 'Download PDF'}</span>
        </button>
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
        rowClassName={(row) =>
          row._depth > 0
            ? 'bg-slate-50/70 hover:bg-slate-100/80'
            : row._hasChildren && row._isExpanded
              ? 'bg-primary/[0.03] hover:bg-primary/[0.06]'
              : ''
        }
        emptyState={{
          title: 'No members found',
          description: 'Try changing your search query or filters.'
        }}
        pagination={{
          currentPage: safePage,
          totalPages,
          total: memberTree.totalRoots,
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

      <Modal
        isOpen={addModalOpen}
        onClose={() => { setAddModalOpen(false); setEditingMemberId(''); setNewMemberErrors({}) }}
        title={editingMemberId ? 'Edit Member' : 'Add Member Under Your Account'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleAddMemberSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>First Name <span className="text-rose-500">*</span></label>
              <input
                className={`${inputCls} ${newMemberErrors.first_name ? 'border-rose-400 focus:border-rose-500' : ''}`}
                placeholder="Enter first name"
                value={newMember.first_name}
                onChange={(e) => {
                  setNewMember((p) => ({ ...p, first_name: e.target.value }))
                  if (newMemberErrors.first_name) setNewMemberErrors((p) => ({ ...p, first_name: '' }))
                }}
              />
              {newMemberErrors.first_name && (
                <p className="mt-1 text-xs text-rose-600 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5 shrink-0" />{newMemberErrors.first_name}</p>
              )}
            </div>
            <div>
              <label className={labelCls}>Middle Name</label>
              <input
                className={inputCls}
                placeholder="Father / Husband name"
                value={newMember.middle_name}
                onChange={(e) => setNewMember((p) => ({ ...p, middle_name: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelCls}>Last Name</label>
              <input
                className={inputCls}
                placeholder="Enter surname"
                value={newMember.last_name}
                onChange={(e) => setNewMember((p) => ({ ...p, last_name: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Mobile Number <span className="text-rose-500">*</span></label>
              <input
                type="tel"
                className={`${inputCls} ${newMemberErrors.number ? 'border-rose-400 focus:border-rose-500' : ''}`}
                placeholder="10-digit mobile number"
                value={newMember.number}
                onChange={(e) => {
                  setNewMember((p) => ({ ...p, number: e.target.value }))
                  if (newMemberErrors.number) setNewMemberErrors((p) => ({ ...p, number: '' }))
                }}
              />
              {newMemberErrors.number && (
                <p className="mt-1 text-xs text-rose-600 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5 shrink-0" />{newMemberErrors.number}</p>
              )}
            </div>
            <div>
              <label className={labelCls}>Email (Optional)</label>
              <input
                type="email"
                className={`${inputCls} ${newMemberErrors.email ? 'border-rose-400 focus:border-rose-500' : ''}`}
                placeholder="Enter email address"
                value={newMember.email}
                onChange={(e) => {
                  setNewMember((p) => ({ ...p, email: e.target.value }))
                  if (newMemberErrors.email) setNewMemberErrors((p) => ({ ...p, email: '' }))
                }}
              />
              {newMemberErrors.email && (
                <p className="mt-1 text-xs text-rose-600 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5 shrink-0" />{newMemberErrors.email}</p>
              )}
            </div>
            <div>
              <label className={labelCls}>Relation With You {!editingMemberIsSelf && <span className="text-rose-500">*</span>}</label>
              <select
                disabled={editingMemberIsSelf}
                className={`${inputCls} ${editingMemberIsSelf ? 'opacity-60 cursor-not-allowed' : ''} ${newMemberErrors.relation ? 'border-rose-400 focus:border-rose-500' : ''}`}
                value={editingMemberIsSelf ? 'Self' : newMember.relation}
                onChange={(e) => {
                  setNewMember((p) => ({ ...p, relation: e.target.value }))
                  if (newMemberErrors.relation) setNewMemberErrors((p) => ({ ...p, relation: '' }))
                }}
              >
                {editingMemberIsSelf
                  ? <option value="Self">Self (Family Head)</option>
                  : RELATION_OPTIONS.map((rel) => <option key={rel} value={rel}>{rel}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Gender</label>
              <select className={inputCls} value={newMember.gender} onChange={(e) => setNewMember((p) => ({ ...p, gender: e.target.value }))}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Date of Birth</label>
              <input type="date" className={inputCls} value={newMember.dob} onChange={(e) => setNewMember((p) => ({ ...p, dob: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Blood Group</label>
              <select className={inputCls} value={newMember.blood_group} onChange={(e) => setNewMember((p) => ({ ...p, blood_group: e.target.value }))}>
                <option value="">Select</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Marital Status</label>
              <select className={inputCls} value={newMember.marital_status} onChange={(e) => setNewMember((p) => ({ ...p, marital_status: e.target.value }))}>
                <option value="Unmarried">Unmarried</option>
                <option value="Married">Married</option>
                <option value="Divorced">Divorced</option>
                <option value="Widowed">Widowed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Country</label>
              <select className={inputCls} value={newMember.country} onChange={(e) => setNewMember((p) => ({ ...p, country: e.target.value, state: '', city: '' }))}>
                <option value="">Select Country</option>
                {countryOptions.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>State</label>
              <select className={inputCls} value={newMember.state} onChange={(e) => setNewMember((p) => ({ ...p, state: e.target.value, city: '' }))}>
                <option value="">Select State</option>
                {getStateOptions(newMember.country).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>City</label>
              <select className={inputCls} value={newMember.city} onChange={(e) => setNewMember((p) => ({ ...p, city: e.target.value }))}>
                <option value="">Select City</option>
                {getCityOptions(newMember.state, newMember.country).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Village</label>
              <input className={inputCls} placeholder="Enter village" value={newMember.village} onChange={(e) => setNewMember((p) => ({ ...p, village: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Occupation</label>
              <input className={inputCls} placeholder="e.g. Business / Student" value={newMember.occupation} onChange={(e) => setNewMember((p) => ({ ...p, occupation: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Pincode</label>
              <input
                maxLength={6}
                className={`${inputCls} ${newMemberErrors.pincode ? 'border-rose-400 focus:border-rose-500' : ''}`}
                placeholder="6-digit pincode"
                value={newMember.pincode}
                onChange={(e) => {
                  setNewMember((p) => ({ ...p, pincode: e.target.value }))
                  if (newMemberErrors.pincode) setNewMemberErrors((p) => ({ ...p, pincode: '' }))
                }}
              />
              {newMemberErrors.pincode && (
                <p className="mt-1 text-xs text-rose-600 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5 shrink-0" />{newMemberErrors.pincode}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Address</label>
              <textarea rows={2} className={`${inputCls} resize-none`} placeholder="Enter residential address" value={newMember.address} onChange={(e) => setNewMember((p) => ({ ...p, address: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Profile Photo (Optional)</label>
              <input
                type="file"
                accept="image/*"
                className={`${inputCls} text-xs file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:font-semibold file:cursor-pointer`}
                onChange={(e) => {
                  setNewMember((p) => ({ ...p, profile_image: e.target.files?.[0] || null }))
                  setRemoveMemberImg(false)
                }}
              />
              {editingMemberId && existingMemberImg && !removeMemberImg && !newMember.profile_image && (
                <div className="mt-2 flex items-center gap-2 text-xs text-text-secondary">
                  <img src={assetUrl(existingMemberImg)} alt="Current" className="w-9 h-9 rounded-full object-cover border border-border" />
                  <button
                    type="button"
                    onClick={() => setRemoveMemberImg(true)}
                    className="text-rose-600 hover:underline font-semibold cursor-pointer"
                  >
                    Remove photo
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => { setAddModalOpen(false); setEditingMemberId(''); setNewMemberErrors({}) }} disabled={addingMember}>Cancel</Button>
            <Button type="submit" isLoading={addingMember} disabled={addingMember} icon={editingMemberId ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}>
              {editingMemberId ? 'Save Changes' : 'Add Member'}
            </Button>
          </div>
        </form>
      </Modal>

      <ImagePreviewModal
        isOpen={Boolean(previewImage.url)}
        imageUrl={previewImage.url}
        title={previewImage.title}
        onClose={() => setPreviewImage({ url: '', title: '' })}
      />
    </div>
  )
}
