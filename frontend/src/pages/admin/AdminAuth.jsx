import { useEffect, useState } from 'react'
import api from '../../lib/api.js'

function AdminAuth() {
  const [credentials, setCredentials] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/admin/session')
      .then(({ data }) => {
        if (!active) return
        if (data?.admin) window.location.replace('/admin/dashboard')
        else setError('No active admin session. Sign in below.')
      })
      .catch((requestError) => {
        if (active && requestError.response?.status !== 401) setError(requestError.response?.data?.error || 'Could not check your admin session.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function login(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await api.post('/admin/login', credentials)
      window.location.replace('/admin/dashboard')
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not sign in.')
      setSubmitting(false)
    }
  }

  return (
    <main className="admin-login-wrap">
      <form className="admin-login-card" onSubmit={login}>
        <a className="admin-login-brand" href="/">GUARDEXHQ <span>SUPPORT</span></a>
        <div className="eyebrow"><span /> PRIVATE STAFF ACCESS</div>
        <h1>Admin sign in</h1>
        <p>Sign in to view support conversations and manage community safety tips.</p>
        <label htmlFor="admin-email">Admin email</label>
        <input id="admin-email" autoComplete="username" onChange={(event) => setCredentials({ ...credentials, email: event.target.value })} required type="email" value={credentials.email} />
        <label htmlFor="admin-password">Password</label>
        <input id="admin-password" autoComplete="current-password" onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} required type="password" value={credentials.password} />
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button className="button button-primary" disabled={loading || submitting} type="submit">{loading || submitting ? 'Please wait…' : 'Sign in to admin'}</button>
        <a href="/">Return to GuardexHQ</a>
      </form>
    </main>
  )
}

export default AdminAuth
