import axios from 'axios'
import { toast } from './toast'

export const API_BASE = import.meta.env.VITE_API_BASE || `http://${window.location.hostname}:5006`

export const assetUrl = (path) => {
  if (!path) return ''
  const cleanPath = Array.isArray(path) ? path[0] : path
  if (!cleanPath || typeof cleanPath !== 'string') return ''
  if (/^https?:\/\//i.test(cleanPath)) return cleanPath
  return `${API_BASE}${cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`}`
}

export const uploadFileToDigitalks = async (file, folder = 'kshatriya-samaj') => {
  if (!file) return ''
  const formData = new FormData()
  formData.append('folder_structure', folder)
  formData.append('file', file)

  const res = await api.post('/upload', formData)
  const url = res.data?.data?.url || res.data?.data?.file_url || res.data?.file_url || res.data?.url
  if (url) return url
  throw new Error(res.data?.message || 'Failed to upload file')
}

export const getActualSubdomain = () => ''
export const getSubdomainTenant = () => ''

export const getDomainCommunityName = () =>
  localStorage.getItem('web_name') || 'Shri Surat Kshatriya Samaj Trust'

export const getCommunityFullName = () =>
  localStorage.getItem('web_name') || 'Shri Surat Kshatriya Samaj Trust'

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: { 'Content-Type': 'multipart/form-data' },
  timeout: 120000,
  transitional: { clarifyTimeoutError: true }
})

export const memberApi = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 120000,
  transitional: { clarifyTimeoutError: true }
})

const setupInterceptors = (axiosInstance) => {
  axiosInstance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('auth_token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      if (config.data instanceof FormData) {
        if (config.headers?.delete) {
          config.headers.delete('Content-Type')
          config.headers.delete('content-type')
        } else if (config.headers) {
          delete config.headers['Content-Type']
          delete config.headers['content-type']
        }
      }
      return config
    },
    (error) => Promise.reject(error)
  )

  axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login'
        }
        return Promise.reject(error)
      }

      const errorMessage = error.response?.data?.message || error.response?.data?.error
      if (errorMessage && !error.config?.skipErrorToast && !error.config?.silent) {
        toast.error(errorMessage)
        error.isToastShown = true
      }

      return Promise.reject(error)
    }
  )
}

setupInterceptors(api)
setupInterceptors(memberApi)

export const formatDate = (val) => {
  if (!val) return '-'
  try {
    const d = new Date(val)
    if (isNaN(d.getTime())) return String(val)
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    return `${day}/${month}/${year}`
  } catch {
    return String(val || '-')
  }
}

export default api
