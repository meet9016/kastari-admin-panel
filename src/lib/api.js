import axios from 'axios'
import { toast } from './toast'
import { getLoaderLabel, startGlobalLoader, stopGlobalLoader } from './globalLoader'

const resolveApiBase = () => {
  if (process.env.NEXT_PUBLIC_API_BASE) return process.env.NEXT_PUBLIC_API_BASE
  if (typeof window !== 'undefined') return `http://${window.location.hostname}:5006`
  return 'http://localhost:5006'
}

export const API_BASE = resolveApiBase()

export const assetUrl = (path) => {
  if (!path) return ''
  if (typeof path === 'object' && path?.src) return path.src
  const cleanPath = Array.isArray(path) ? path[0] : path
  if (!cleanPath || typeof cleanPath !== 'string') return ''
  if (/^https?:\/\//i.test(cleanPath) || cleanPath.startsWith('/_next/')) return cleanPath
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

export const getDomainCommunityName = () => {
  if (typeof window === 'undefined') return 'Shri Surat Kshatriya Samaj Trust'
  return localStorage.getItem('web_name') || 'Shri Surat Kshatriya Samaj Trust'
}

export const getCommunityFullName = () => {
  if (typeof window === 'undefined') return 'Shri Surat Kshatriya Samaj Trust'
  return localStorage.getItem('web_name') || 'Shri Surat Kshatriya Samaj Trust'
}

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

const setupInterceptors = (axiosInstance, trackLoader = false) => {
  const stopIfTracked = (config) => {
    if (trackLoader && config?.__loaderTracked) {
      config.__loaderTracked = false
      stopGlobalLoader()
    }
  }

  axiosInstance.interceptors.request.use(
    (config) => {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('auth_token')
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
      }
      if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
        if (config.headers?.delete) {
          config.headers.delete('Content-Type')
          config.headers.delete('content-type')
        } else if (config.headers) {
          delete config.headers['Content-Type']
          delete config.headers['content-type']
        }
      }
      if (trackLoader && !config.silent && !config.skipLoader) {
        config.__loaderTracked = true
        const method = String(config.method || 'get').toLowerCase()
        const isMutation = method === 'post' || method === 'put' || method === 'patch' || method === 'delete'
        startGlobalLoader(config.loaderText || getLoaderLabel(method), isMutation || Boolean(config.forceLoader))
      }
      return config
    },
    (error) => {
      stopIfTracked(error?.config)
      return Promise.reject(error)
    }
  )

  axiosInstance.interceptors.response.use(
    (response) => {
      stopIfTracked(response?.config)
      return response
    },
    (error) => {
      stopIfTracked(error?.config)
      if (error.response?.status === 401) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('auth_user')
          if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/admin/login')) {
            window.location.href = window.location.pathname.startsWith('/admin') ? '/admin/login' : '/login'
          }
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

setupInterceptors(api, true)
setupInterceptors(memberApi, false)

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
