import axios from 'axios'

const configuredApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
const configuredLocalApiUrl = configuredApiUrl && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(configuredApiUrl)
  ? (configuredApiUrl.endsWith('/api') ? configuredApiUrl : `${configuredApiUrl}/api`)
  : null
const apiBaseUrl = import.meta.env.DEV
  ? configuredLocalApiUrl || '/api'
  : configuredApiUrl
    ? (configuredApiUrl.endsWith('/api') ? configuredApiUrl : `${configuredApiUrl}/api`)
    : 'https://api.guardexhq.site/api'

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 20000,
  withCredentials: true,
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
