'use client'

import React, { useCallback, useContext, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Globe, Map, MapPin, Plus, Edit2, Trash2 } from 'lucide-react'
import api from '../lib/api'
import { MASTER_ENDPOINTS } from '../utils/endpoints'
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
import useDebounce from '../hooks/useDebounce'

const notifyLocationsUpdated = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('master-locations-updated'))
  }
}

export default function MasterManager() {
  const { user } = useContext(AuthContext)
  const canAdd = hasPermission(user, 'master.add')
  const canEdit = hasPermission(user, 'master.edit')
  const canDelete = hasPermission(user, 'master.delete')

  const router = useRouter()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get('tab')
  const validTab = ['countries', 'states', 'cities'].includes(tabParam) ? tabParam : 'countries'
  const [activeTab, setActiveTab] = useState(validTab) // 'countries' | 'states' | 'cities'

  useEffect(() => {
    if (['countries', 'states', 'cities'].includes(tabParam)) {
      setActiveTab(tabParam)
      setSearch('')
      if (tabParam === 'countries') { setFilterCountryId(''); setFilterStateId('') }
      if (tabParam === 'states') setFilterStateId('')
    }
  }, [tabParam])

  const handleTabSwitch = (key) => {
    setActiveTab(key)
    setSearch('')
    if (key === 'countries') { setFilterCountryId(''); setFilterStateId('') }
    if (key === 'states') setFilterStateId('')
    router.replace(`/admin/master?tab=${key}`)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sidebar-query-changed', { detail: `?tab=${key}` }))
    }
  }
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)

  const [countries, setCountries] = useState([])
  const [states, setStates] = useState([])
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Filter dropdowns
  const [filterCountryId, setFilterCountryId] = useState('')
  const [filterStateId, setFilterStateId] = useState('')

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [formData, setFormData] = useState({ name: '', country_id: '', state_id: '', status: 1 })
  const [fieldError, setFieldError] = useState('')

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true)
      const [cRes, sRes, ciRes] = await Promise.all([
        api.get(MASTER_ENDPOINTS.COUNTRIES),
        api.get(MASTER_ENDPOINTS.STATES),
        api.get(MASTER_ENDPOINTS.CITIES)
      ])
      setCountries(Array.isArray(cRes.data?.data) ? cRes.data.data : [])
      setStates(Array.isArray(sRes.data?.data) ? sRes.data.data : [])
      setCities(Array.isArray(ciRes.data?.data) ? ciRes.data.data : [])
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  const openCreate = () => {
    setSelectedId('')
    setFieldError('')
    setFormData({
      name: '',
      country_id: filterCountryId || (countries[0]?.id || ''),
      state_id: filterStateId || '',
      status: 1
    })
    setIsModalOpen(true)
  }

  const openEdit = (row) => {
    setSelectedId(row.id)
    setFieldError('')
    setFormData({
      name: row.name || '',
      country_id: row.country_id || '',
      state_id: row.state_id || '',
      status: Number(row.status ?? 1)
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      setFieldError('Name is required')
      return
    }
    if (activeTab === 'states' && !formData.country_id) {
      setFieldError('Please select a country')
      return
    }
    if (activeTab === 'cities' && !formData.state_id) {
      setFieldError('Please select a state')
      return
    }

    setSaving(true)
    setFieldError('')
    try {
      const payload = {
        name: formData.name.trim(),
        status: Number(formData.status ?? 1),
        ...(activeTab === 'states' ? { country_id: formData.country_id } : {}),
        ...(activeTab === 'cities' ? { state_id: formData.state_id } : {})
      }

      if (activeTab === 'countries') {
        if (selectedId) await api.put(MASTER_ENDPOINTS.COUNTRY_BY_ID(selectedId), payload, { headers: { 'Content-Type': 'application/json' } })
        else await api.post(MASTER_ENDPOINTS.COUNTRIES, payload, { headers: { 'Content-Type': 'application/json' } })
      } else if (activeTab === 'states') {
        if (selectedId) await api.put(MASTER_ENDPOINTS.STATE_BY_ID(selectedId), payload, { headers: { 'Content-Type': 'application/json' } })
        else await api.post(MASTER_ENDPOINTS.STATES, payload, { headers: { 'Content-Type': 'application/json' } })
      } else {
        if (selectedId) await api.put(MASTER_ENDPOINTS.CITY_BY_ID(selectedId), payload, { headers: { 'Content-Type': 'application/json' } })
        else await api.post(MASTER_ENDPOINTS.CITIES, payload, { headers: { 'Content-Type': 'application/json' } })
      }

      toast.success(`${activeTab === 'countries' ? 'Country' : activeTab === 'states' ? 'State' : 'City'} saved successfully`)
      setIsModalOpen(false)
      await fetchAll()
      notifyLocationsUpdated()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (row) => {
    if (!canEdit) return
    const nextStatus = Number(row.status) === 1 ? 0 : 1
    try {
      const url = activeTab === 'countries'
        ? MASTER_ENDPOINTS.COUNTRY_BY_ID(row.id)
        : activeTab === 'states'
          ? MASTER_ENDPOINTS.STATE_BY_ID(row.id)
          : MASTER_ENDPOINTS.CITY_BY_ID(row.id)
      const payload = {
        name: row.name,
        status: nextStatus,
        ...(activeTab === 'states' ? { country_id: row.country_id } : {}),
        ...(activeTab === 'cities' ? { state_id: row.state_id } : {})
      }
      await api.put(url, payload, { headers: { 'Content-Type': 'application/json' } })
      toast.success('Status updated')
      await fetchAll()
      notifyLocationsUpdated()
    } catch (_) {}
  }

  const handleDelete = async (row) => {
    const label = activeTab === 'countries' ? 'country' : activeTab === 'states' ? 'state' : 'city'
    if (!await confirm(`Delete ${label} "${row.name}"?`)) return
    try {
      const url = activeTab === 'countries'
        ? MASTER_ENDPOINTS.COUNTRY_BY_ID(row.id)
        : activeTab === 'states'
          ? MASTER_ENDPOINTS.STATE_BY_ID(row.id)
          : MASTER_ENDPOINTS.CITY_BY_ID(row.id)
      await api.delete(url)
      toast.success('Deleted successfully')
      await fetchAll()
      notifyLocationsUpdated()
    } catch (_) {}
  }

  const searchNorm = debouncedSearch.trim().toLowerCase()

  const filteredCountries = countries.filter((c) => !searchNorm || c.name.toLowerCase().includes(searchNorm))
  const filteredStates = states.filter((s) => {
    if (filterCountryId && String(s.country_id) !== String(filterCountryId)) return false
    if (searchNorm && !s.name.toLowerCase().includes(searchNorm) && !(s.country_name || '').toLowerCase().includes(searchNorm)) return false
    return true
  })
  const filteredCities = cities.filter((c) => {
    if (filterCountryId && String(c.country_id) !== String(filterCountryId)) return false
    if (filterStateId && String(c.state_id) !== String(filterStateId)) return false
    if (searchNorm && !c.name.toLowerCase().includes(searchNorm) && !(c.state_name || '').toLowerCase().includes(searchNorm)) return false
    return true
  })

  const countryOptions = countries.map((c) => ({ value: c.id, label: c.name }))
  const stateFilterOptions = states
    .filter((s) => !filterCountryId || String(s.country_id) === String(filterCountryId))
    .map((s) => ({ value: s.id, label: s.name }))
  const modalStateOptions = states
    .filter((s) => !formData.country_id || String(s.country_id) === String(formData.country_id))
    .map((s) => ({ value: s.id, label: s.name, sublabel: s.country_name }))

  const activeRows = activeTab === 'countries' ? filteredCountries : activeTab === 'states' ? filteredStates : filteredCities

  const columns = [
    {
      header: activeTab === 'countries' ? 'Country Name' : activeTab === 'states' ? 'State Name' : 'City Name',
      key: 'name',
      render: (row) => <span className="font-semibold text-text">{row.name}</span>
    },
    ...(activeTab === 'states' || activeTab === 'cities'
      ? [{
          header: 'Country',
          key: 'country_name',
          render: (row) => <span className="text-xs font-medium text-text-secondary">{row.country_name || '-'}</span>
        }]
      : []),
    ...(activeTab === 'cities'
      ? [{
          header: 'State',
          key: 'state_name',
          render: (row) => <span className="text-xs font-medium text-text">{row.state_name || '-'}</span>
        }]
      : []),
    {
      header: 'Status',
      key: 'status',
      render: (row) => (
        <Switch
          checked={Number(row.status) === 1}
          onChange={() => handleToggleStatus(row)}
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
          {canEdit && (
            <button
              type="button"
              onClick={() => openEdit(row)}
              className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl cursor-pointer"
              title="Edit"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => handleDelete(row)}
              className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl cursor-pointer"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Location Master</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage Countries, States, and Cities. All active entries automatically populate dropdowns across the entire project.
          </p>
        </div>
        {canAdd && (
          <Button onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
            Add {activeTab === 'countries' ? 'Country' : activeTab === 'states' ? 'State' : 'City'}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {[
          { key: 'countries', label: `Countries (${countries.length})`, icon: Globe },
          { key: 'states', label: `States (${states.length})`, icon: Map },
          { key: 'cities', label: `Cities (${cities.length})`, icon: MapPin }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => handleTabSwitch(tab.key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              activeTab === tab.key
                ? 'bg-primary text-white border-primary shadow-sm'
                : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Search & Parent Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${activeTab}...`}
        />
        <div className="flex flex-wrap items-center gap-2">
          {(activeTab === 'states' || activeTab === 'cities') && (
            <Select
              value={filterCountryId}
              onChange={(val) => { setFilterCountryId(val); setFilterStateId('') }}
              placeholder="All Countries"
              className="w-44"
              options={[{ value: '', label: 'All Countries' }, ...countryOptions]}
            />
          )}
          {activeTab === 'cities' && (
            <Select
              value={filterStateId}
              onChange={setFilterStateId}
              placeholder="All States"
              className="w-44"
              options={[{ value: '', label: 'All States' }, ...stateFilterOptions]}
            />
          )}
        </div>
      </div>

      <Table
        columns={columns}
        data={activeRows}
        keyField="id"
        loading={loading}
        emptyState={{
          icon: activeTab === 'countries' ? Globe : activeTab === 'states' ? Map : MapPin,
          title: `No ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Found`,
          description: `Add a new ${activeTab === 'countries' ? 'country' : activeTab === 'states' ? 'state' : 'city'} to use it across all forms.`,
          actionLabel: canAdd ? `Add ${activeTab === 'countries' ? 'Country' : activeTab === 'states' ? 'State' : 'City'}` : undefined,
          onAction: canAdd ? openCreate : undefined
        }}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`${selectedId ? 'Edit' : 'Add'} ${activeTab === 'countries' ? 'Country' : activeTab === 'states' ? 'State' : 'City'}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {(activeTab === 'states' || activeTab === 'cities') && (
            <Select
              label="Country"
              required={activeTab === 'states'}
              value={formData.country_id}
              onChange={(val) => setFormData((p) => ({ ...p, country_id: val, state_id: '' }))}
              placeholder="Select Country"
              options={countryOptions}
            />
          )}

          {activeTab === 'cities' && (
            <Select
              label="State"
              required
              value={formData.state_id}
              onChange={(val) => setFormData((p) => ({ ...p, state_id: val }))}
              placeholder="Select State"
              options={modalStateOptions}
            />
          )}

          <Input
            label={activeTab === 'countries' ? 'Country Name' : activeTab === 'states' ? 'State Name' : 'City Name'}
            required
            value={formData.name}
            onChange={(e) => {
              setFormData((p) => ({ ...p, name: e.target.value }))
              if (fieldError) setFieldError('')
            }}
            error={fieldError}
            placeholder={activeTab === 'countries' ? 'e.g. India' : activeTab === 'states' ? 'e.g. Gujarat' : 'e.g. Surat'}
          />

          <Switch
            label="Status"
            checked={Number(formData.status ?? 1) === 1}
            onChange={(val) => setFormData((p) => ({ ...p, status: val ? 1 : 0 }))}
            activeLabel="Active"
            inactiveLabel="Inactive"
          />

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setIsModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving}>
              {selectedId ? 'Update' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
