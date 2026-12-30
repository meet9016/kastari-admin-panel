'use client'

import React, { useCallback, useContext, useEffect, useState } from 'react'
import { ShieldCheck, Users, SlidersHorizontal, Plus, Edit2, Trash2, Save } from 'lucide-react'
import api from '../lib/api'
import { ROLE_ENDPOINTS } from '../utils/endpoints'
import { confirm } from '../lib/confirm'
import { toast } from '../lib/toast'
import { AuthContext } from '../context/AuthContext'
import { hasPermission } from '../lib/permissions'
import Modal from '../components/Modal'
import Table from '../components/common/Table'
import Button from '../components/common/Button'
import Input from '../components/common/Input'
import Select from '../components/common/Select'
import Switch from '../components/common/Switch'

const emptyRole = { name: '', description: '', role_type: 'general', permissions: [], status: 1 }
const emptyAdmin = { first_name: '', last_name: '', email: '', number: '', password: '', designation: 'Committee Admin', role_id: '', status: 1 }

const DEFAULT_APP_SETTINGS = {
  allow_public_registration: true,
  require_registration_approval: true,
  enable_matrimonial: true,
  enable_business_directory: true,
  enable_job_portal: true,
  enable_donations: true,
  enable_community_requests: true,
  maintenance_mode: false,
  maintenance_message: 'We are currently performing scheduled maintenance. Please check back soon.',
  app_version: '1.0.0',
  support_email: 'info@kshatriyasamaaj.org',
  support_phone: '+91 261 2325686'
}

export default function RolesAppSettings() {
  const { user } = useContext(AuthContext)
  const canAdd = hasPermission(user, 'roles.add')
  const canEdit = hasPermission(user, 'roles.edit')
  const canDelete = hasPermission(user, 'roles.delete')

  const [activeTab, setActiveTab] = useState('roles') // 'roles' | 'admins' | 'app-settings'
  const [roles, setRoles] = useState([])
  const [permConfig, setPermConfig] = useState({ actions: [], modules: [], permissions: [] })
  const [admins, setAdmins] = useState([])
  const [appSettings, setAppSettings] = useState(DEFAULT_APP_SETTINGS)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Role modal
  const [roleModal, setRoleModal] = useState(false)
  const [roleId, setRoleId] = useState('')
  const [roleForm, setRoleForm] = useState(emptyRole)

  // Admin modal
  const [adminModal, setAdminModal] = useState(false)
  const [adminId, setAdminId] = useState('')
  const [adminForm, setAdminForm] = useState(emptyAdmin)

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true)
      const [rolesRes, permRes, adminRes, settingsRes] = await Promise.all([
        api.get(ROLE_ENDPOINTS.GET_LIST),
        api.get(ROLE_ENDPOINTS.PERMISSIONS),
        api.get(ROLE_ENDPOINTS.ADMIN_USERS),
        api.get(ROLE_ENDPOINTS.GET_APP_SETTINGS)
      ])
      setRoles(Array.isArray(rolesRes.data?.data) ? rolesRes.data.data : [])
      setPermConfig(permRes.data?.data || { actions: [], modules: [], permissions: [] })
      setAdmins(Array.isArray(adminRes.data?.data) ? adminRes.data.data : [])
      setAppSettings({ ...DEFAULT_APP_SETTINGS, ...(settingsRes.data?.data || {}) })
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  const togglePermission = (key) => {
    setRoleForm((prev) => {
      const exists = prev.permissions.includes(key)
      return {
        ...prev,
        permissions: exists ? prev.permissions.filter((p) => p !== key) : [...prev.permissions, key]
      }
    })
  }

  const toggleAllPermissions = () => {
    const allKeys = (permConfig.permissions || []).map((p) => p.key)
    setRoleForm((prev) => ({
      ...prev,
      permissions: prev.permissions.length === allKeys.length ? [] : allKeys
    }))
  }

  const handleSaveRole = async (e) => {
    e.preventDefault()
    if (!roleForm.name.trim()) {
      toast.error('Role name is required')
      return
    }
    setSaving(true)
    try {
      if (roleId) {
        await api.put(ROLE_ENDPOINTS.UPDATE(roleId), roleForm, { headers: { 'Content-Type': 'application/json' } })
        toast.success('Role updated successfully')
      } else {
        await api.post(ROLE_ENDPOINTS.CREATE, roleForm, { headers: { 'Content-Type': 'application/json' } })
        toast.success('Role created successfully')
      }
      setRoleModal(false)
      fetchAll()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteRole = async (row) => {
    if (!await confirm(`Delete role "${row.name}"? Users assigned this role will be unassigned.`)) return
    try {
      await api.delete(ROLE_ENDPOINTS.DELETE(row.id))
      toast.success('Role deleted')
      fetchAll()
    } catch (_) {}
  }

  const handleSaveAdmin = async (e) => {
    e.preventDefault()
    if (!adminId && (!adminForm.first_name.trim() || !adminForm.number.trim())) {
      toast.error('First name and mobile number are required')
      return
    }
    setSaving(true)
    try {
      if (adminId) {
        await api.put(
          ROLE_ENDPOINTS.UPDATE_ADMIN(adminId),
          {
            role_id: adminForm.role_id || '',
            designation: adminForm.designation,
            status: adminForm.status,
            ...(adminForm.password.trim() ? { password: adminForm.password.trim() } : {})
          },
          { headers: { 'Content-Type': 'application/json' } }
        )
        toast.success('Admin user updated')
      } else {
        await api.post(ROLE_ENDPOINTS.CREATE_ADMIN, adminForm, { headers: { 'Content-Type': 'application/json' } })
        toast.success('Admin user created')
      }
      setAdminModal(false)
      fetchAll()
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteAdmin = async (row) => {
    if (!await confirm(`Remove admin access for "${row.name}"?`)) return
    try {
      await api.delete(ROLE_ENDPOINTS.DELETE_ADMIN(row.id))
      toast.success('Admin access removed')
      fetchAll()
    } catch (_) {}
  }

  const handleSaveAppSettings = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await api.put(ROLE_ENDPOINTS.UPDATE_APP_SETTINGS, appSettings, { headers: { 'Content-Type': 'application/json' } })
      setAppSettings({ ...DEFAULT_APP_SETTINGS, ...(res.data?.data || appSettings) })
      toast.success('Application settings saved!')
    } catch (_) {
    } finally {
      setSaving(false)
    }
  }

  const groupedModules = (() => {
    const map = new Map()
    ;(permConfig.permissions || []).forEach((p) => {
      const modKey = p.module || p.key.split('.')[0]
      const modLabel = p.module_label || p.label || modKey
      if (!map.has(modKey)) map.set(modKey, { key: modKey, label: modLabel, permissions: [] })
      map.get(modKey).permissions.push(p)
    })
    return Array.from(map.values())
  })()

  return (
    <div className="space-y-5 animate-slide-up text-text max-w-[1500px] mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">User Roles &amp; Application Settings</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Configure role-based access permissions, assign admin accounts, and control application-level settings.
          </p>
        </div>
        {activeTab === 'roles' && canAdd && (
          <Button onClick={() => { setRoleId(''); setRoleForm(emptyRole); setRoleModal(true) }} icon={<Plus className="w-4 h-4" />}>
            Create Role
          </Button>
        )}
        {activeTab === 'admins' && canAdd && (
          <Button onClick={() => { setAdminId(''); setAdminForm(emptyAdmin); setAdminModal(true) }} icon={<Plus className="w-4 h-4" />}>
            Add Admin User
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {[
          { key: 'roles', label: `Roles & Permissions (${roles.length})`, icon: ShieldCheck },
          { key: 'admins', label: `Admin Users (${admins.length})`, icon: Users },
          { key: 'app-settings', label: 'Application Settings', icon: SlidersHorizontal }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              activeTab === tab.key ? 'bg-primary text-white border-primary shadow-sm' : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'roles' && (
        <Table
          columns={[
            {
              header: 'Role',
              key: 'name',
              render: (row) => (
                <div>
                  <p className="font-semibold text-text">{row.name}</p>
                  {row.description && <p className="text-xs text-text-secondary">{row.description}</p>}
                </div>
              )
            },
            {
              header: 'Type',
              key: 'role_type',
              render: (row) => (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-primary/10 text-primary">
                  {row.role_type}
                </span>
              )
            },
            {
              header: 'Permissions',
              key: 'permission_count',
              render: (row) => <span className="text-xs font-semibold text-text">{row.permission_count} granted</span>
            },
            {
              header: 'Status',
              key: 'status',
              render: (row) => (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${Number(row.status) === 1 ? 'bg-emerald-500/10 text-emerald-600' : 'bg-slate-500/10 text-slate-500'}`}>
                  {Number(row.status) === 1 ? 'Active' : 'Inactive'}
                </span>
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
                      onClick={() => {
                        setRoleId(row.id)
                        setRoleForm({
                          name: row.name,
                          description: row.description || '',
                          role_type: row.role_type || 'general',
                          permissions: Array.isArray(row.permissions) ? row.permissions : [],
                          status: Number(row.status ?? 1)
                        })
                        setRoleModal(true)
                      }}
                      className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl cursor-pointer"
                      title="Edit Role"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={() => handleDeleteRole(row)} className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl cursor-pointer" title="Delete Role">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )
            }
          ]}
          data={roles}
          keyField="id"
          loading={loading}
          emptyState={{
            icon: ShieldCheck,
            title: 'No Custom Roles Created',
            description: 'Create roles to delegate specific admin panel modules to committee members.',
            actionLabel: canAdd ? 'Create Role' : undefined,
            onAction: canAdd ? () => { setRoleId(''); setRoleForm(emptyRole); setRoleModal(true) } : undefined
          }}
        />
      )}

      {activeTab === 'admins' && (
        <Table
          columns={[
            {
              header: 'Admin User',
              key: 'name',
              render: (row) => (
                <div>
                  <p className="font-semibold text-text">{row.name}</p>
                  <p className="text-xs text-text-secondary">{row.email || '-'}</p>
                </div>
              )
            },
            { header: 'Mobile', key: 'number', render: (row) => <span className="text-xs text-text">{row.number || '-'}</span> },
            { header: 'Designation', key: 'designation', render: (row) => <span className="text-xs text-text-secondary">{row.designation || '-'}</span> },
            {
              header: 'Assigned Role',
              key: 'role_name',
              render: (row) => (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                  {row.role_name || 'Full Admin'}
                </span>
              )
            },
            {
              header: 'Status',
              key: 'status',
              render: (row) => (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${Number(row.status) === 1 ? 'bg-emerald-500/10 text-emerald-600' : 'bg-slate-500/10 text-slate-500'}`}>
                  {Number(row.status) === 1 ? 'Active' : 'Inactive'}
                </span>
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
                      onClick={() => {
                        setAdminId(row.id)
                        setAdminForm({
                          first_name: row.name,
                          last_name: '',
                          email: row.email || '',
                          number: row.number || '',
                          password: '',
                          designation: row.designation || '',
                          role_id: row.role_id || '',
                          status: Number(row.status ?? 1)
                        })
                        setAdminModal(true)
                      }}
                      className="p-2 text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl cursor-pointer"
                      title="Edit Role / Status"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={() => handleDeleteAdmin(row)} className="p-2 text-error-text bg-error-bg hover:bg-error/20 border border-error-border rounded-xl cursor-pointer" title="Remove Admin Access">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )
            }
          ]}
          data={admins}
          keyField="id"
          loading={loading}
          emptyState={{
            icon: Users,
            title: 'No Admin Users Found',
            description: 'Add authorized committee members as admin panel users.',
            actionLabel: canAdd ? 'Add Admin User' : undefined,
            onAction: canAdd ? () => { setAdminId(''); setAdminForm(emptyAdmin); setAdminModal(true) } : undefined
          }}
        />
      )}

      {activeTab === 'app-settings' && (
        <form onSubmit={handleSaveAppSettings} className="space-y-5">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-text border-b border-border pb-3">Module &amp; Feature Controls</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { key: 'allow_public_registration', label: 'Public Registration' },
                { key: 'require_registration_approval', label: 'Require Admin Approval' },
                { key: 'enable_matrimonial', label: 'Matrimonial Module' },
                { key: 'enable_business_directory', label: 'Business Directory' },
                { key: 'enable_job_portal', label: 'Job Listings Portal' },
                { key: 'enable_donations', label: 'Donations / Donors' },
                { key: 'enable_community_requests', label: 'Community Requests' },
                { key: 'maintenance_mode', label: 'Maintenance Mode' }
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-secondary/30 px-4 py-3">
                  <span className="text-xs font-semibold text-text">{item.label}</span>
                  <Switch
                    checked={Boolean(appSettings[item.key])}
                    onChange={(val) => setAppSettings((p) => ({ ...p, [item.key]: val }))}
                    activeLabel="On"
                    inactiveLabel="Off"
                    disabled={!canEdit}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-text border-b border-border pb-3">App Metadata &amp; Support</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input label="App Version" value={appSettings.app_version} onChange={(e) => setAppSettings((p) => ({ ...p, app_version: e.target.value }))} disabled={!canEdit} />
              <Input label="Support Email" type="email" value={appSettings.support_email} onChange={(e) => setAppSettings((p) => ({ ...p, support_email: e.target.value }))} disabled={!canEdit} />
              <div>
                <label className="block text-sm font-semibold text-text-secondary mb-1.5">Support Helpline</label>
                <input
                  type="text"
                  value={appSettings.support_phone || ''}
                  onChange={(e) => setAppSettings((p) => ({ ...p, support_phone: e.target.value }))}
                  disabled={!canEdit}
                  placeholder="+91 261 2325686"
                  className="w-full px-3 py-2 bg-input-bg text-text border border-border focus:border-primary/50 rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary/20 transition-all"
                />
              </div>
            </div>
            <Input
              type="textarea"
              rows={2}
              label="Maintenance Notice Message"
              value={appSettings.maintenance_message}
              onChange={(e) => setAppSettings((p) => ({ ...p, maintenance_message: e.target.value }))}
              disabled={!canEdit}
            />
          </div>

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit" isLoading={saving} disabled={saving} icon={<Save className="w-4 h-4" />}>
                Save Application Settings
              </Button>
            </div>
          )}
        </form>
      )}

      {/* Role Modal */}
      <Modal isOpen={roleModal} onClose={() => setRoleModal(false)} title={roleId ? 'Edit Role & Permissions' : 'Create Role'} maxWidth="max-w-3xl">
        <form onSubmit={handleSaveRole} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Role Name" required value={roleForm.name} onChange={(e) => setRoleForm((p) => ({ ...p, name: e.target.value }))} />
            <Select label="Role Type" searchable={false} value={roleForm.role_type} onChange={(v) => setRoleForm((p) => ({ ...p, role_type: v }))} options={[{ value: 'general', label: 'General' }, { value: 'trust', label: 'Trust / Committee' }]} />
            <Switch label="Status" checked={Number(roleForm.status) === 1} onChange={(v) => setRoleForm((p) => ({ ...p, status: v ? 1 : 0 }))} />
          </div>
          <Input label="Description" value={roleForm.description} onChange={(e) => setRoleForm((p) => ({ ...p, description: e.target.value }))} />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase text-text-secondary">Module Permissions</label>
              <button type="button" onClick={toggleAllPermissions} className="text-xs font-semibold text-primary hover:underline cursor-pointer">
                {roleForm.permissions.length === (permConfig.permissions || []).length ? 'Unselect All' : 'Select All'}
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto rounded-xl border border-border divide-y divide-border/70">
              {groupedModules.map((mod) => (
                <div key={mod.key} className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text">{mod.label}</span>
                  <div className="flex flex-wrap items-center gap-3">
                    {mod.permissions.map((perm) => (
                      <label key={perm.key} className="inline-flex items-center gap-1.5 text-xs text-text-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={roleForm.permissions.includes(perm.key)}
                          onChange={() => togglePermission(perm.key)}
                          className="rounded border-border text-primary focus:ring-primary/20 cursor-pointer"
                        />
                        <span>{perm.action_label || perm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setRoleModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving}>{roleId ? 'Update Role' : 'Create Role'}</Button>
          </div>
        </form>
      </Modal>

      {/* Admin User Modal */}
      <Modal isOpen={adminModal} onClose={() => setAdminModal(false)} title={adminId ? 'Update Admin User' : 'Add Admin User'} maxWidth="max-w-lg">
        <form onSubmit={handleSaveAdmin} className="space-y-4">
          {!adminId && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Input label="First Name" required value={adminForm.first_name} onChange={(e) => setAdminForm((p) => ({ ...p, first_name: e.target.value }))} />
                <Input label="Last Name" value={adminForm.last_name} onChange={(e) => setAdminForm((p) => ({ ...p, last_name: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Email" type="email" value={adminForm.email} onChange={(e) => setAdminForm((p) => ({ ...p, email: e.target.value }))} />
                <Input label="Mobile Number" required type="tel" value={adminForm.number} onChange={(e) => setAdminForm((p) => ({ ...p, number: e.target.value }))} />
              </div>
            </>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Designation" value={adminForm.designation} onChange={(e) => setAdminForm((p) => ({ ...p, designation: e.target.value }))} />
            <Select
              label="Assigned Role"
              value={adminForm.role_id}
              onChange={(v) => setAdminForm((p) => ({ ...p, role_id: v }))}
              searchable={false}
              options={[
                { value: '', label: 'Full Admin (All Access)' },
                ...roles.map((r) => ({ value: r.id, label: r.name }))
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 items-end">
            <Input
              label={adminId ? 'Reset Password (optional)' : 'Password'}
              type="password"
              placeholder={adminId ? 'Leave blank to keep' : 'Default: 123456'}
              value={adminForm.password}
              onChange={(e) => setAdminForm((p) => ({ ...p, password: e.target.value }))}
            />
            <Switch label="Account Status" checked={Number(adminForm.status) === 1} onChange={(v) => setAdminForm((p) => ({ ...p, status: v ? 1 : 0 }))} />
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setAdminModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving} disabled={saving}>{adminId ? 'Save Changes' : 'Create Admin'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
