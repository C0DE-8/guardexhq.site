import axios from 'axios'

const configuredApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
const apiBaseUrl = configuredApiUrl
  ? (configuredApiUrl.endsWith('/api') ? configuredApiUrl : `${configuredApiUrl}/api`)
  : import.meta.env.PROD ? 'https://api.guardexhq.site/api' : '/api'

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 20000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(undefined, (error) => {
  const url = String(error.config?.url || '')
  const isAdminRequest = url.startsWith('/admin/') && !url.startsWith('/admin/login')
  if (error.response?.status === 401 && isAdminRequest && window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/auth') {
    window.location.replace('/admin/auth')
  }
  return Promise.reject(error)
})

export default api
