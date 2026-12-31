import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
export const WS_BASE_URL =
  import.meta.env.VITE_WS_BASE_URL ||
  `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`

export const ACCESS_TOKEN_KEY = 'conversa_access_token'

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRefreshing = false
let refreshQueue: Array<(token: string | null) => void> = []

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (
      error.response?.status === 401 &&
      !original?._retry &&
      !original?.url?.includes('/auth/login') &&
      !original?.url?.includes('/auth/register') &&
      !original?.url?.includes('/auth/refresh')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push((newToken) => {
            if (!newToken) return reject(error)
            original.headers.Authorization = `Bearer ${newToken}`
            resolve(api(original))
          })
        })
      }
      original._retry = true
      isRefreshing = true
      try {
        const res = await api.post('/auth/refresh')
        const newToken = res.data?.access_token
        if (newToken) {
          localStorage.setItem(ACCESS_TOKEN_KEY, newToken)
          refreshQueue.forEach((cb) => cb(newToken))
          refreshQueue = []
          original.headers.Authorization = `Bearer ${newToken}`
          return api(original)
        }
      } catch {
        localStorage.removeItem(ACCESS_TOKEN_KEY)
        refreshQueue.forEach((cb) => cb(null))
        refreshQueue = []
      } finally {
        isRefreshing = false
      }
    }
    return Promise.reject(error)
  }
)

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data
    const firstDetail = data?.error?.details?.[0]?.msg || data?.detail?.[0]?.msg
    if (typeof firstDetail === 'string' && firstDetail.trim()) {
      return firstDetail.replace(/^Value error,\s*/i, '')
    }
    const apiMsg = data?.error?.message || data?.detail
    if (typeof apiMsg === 'string' && apiMsg.trim()) return apiMsg
    if (!err.response || err.response.status === 502 || err.response.status === 504) {
      return 'Cannot reach the Conversa AI backend server (http://127.0.0.1:8000). Please start the backend server and try again.'
    }
    if (err.response.status === 500 && !data) {
      return 'Backend server unreachable via proxy (port 8000). Start the FastAPI backend and retry.'
    }
  }
  return fallback
}
