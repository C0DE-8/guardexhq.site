import { useCallback, useEffect, useState } from 'react'
import api from '../../lib/api.js'

function Admin() {
  const [admin, setAdmin] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [credentials, setCredentials] = useState({ email: '', password: '' })
  const [authError, setAuthError] = useState('')
  const [statusFilter, setStatusFilter] = useState('open')
  const [conversations, setConversations] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [conversation, setConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/admin/session')
      .then(({ data }) => { if (active) setAdmin(data.admin) })
      .catch(() => {})
      .finally(() => { if (active) setAuthLoading(false) })
    return () => { active = false }
  }, [])

  const refreshConversations = useCallback(async () => {
    const { data } = await api.get('/admin/conversations', { params: { status: statusFilter } })
    setConversations(data.conversations)
    if (!selectedId && data.conversations[0]) setSelectedId(data.conversations[0].id)
  }, [selectedId, statusFilter])

  useEffect(() => {
    if (!admin) return undefined
    const initialLoad = window.setTimeout(() => {
      refreshConversations().catch((requestError) => setError(requestError.response?.data?.error || 'Could not load conversations.'))
    }, 0)
    const timer = window.setInterval(() => {
      refreshConversations().catch(() => {})
    }, 5000)
    return () => {
      window.clearTimeout(initialLoad)
      window.clearInterval(timer)
    }
  }, [admin, refreshConversations])

  const refreshMessages = useCallback(async () => {
    if (!selectedId) return
    const { data } = await api.get(`/admin/conversations/${selectedId}/messages`)
    setConversation(data.conversation)
    setMessages(data.messages)
  }, [selectedId])

  useEffect(() => {
    if (!admin || !selectedId) return undefined
    const initialLoad = window.setTimeout(() => {
      refreshMessages().catch((requestError) => setError(requestError.response?.data?.error || 'Could not load this conversation.'))
    }, 0)
    const timer = window.setInterval(() => refreshMessages().catch(() => {}), 3000)
    return () => {
      window.clearTimeout(initialLoad)
      window.clearInterval(timer)
    }
  }, [admin, refreshMessages, selectedId])

  async function login(event) {
    event.preventDefault()
    setAuthError('')
    setBusy(true)
    try {
      const { data } = await api.post('/admin/login', credentials)
      setAdmin(data.admin)
      setCredentials({ email: '', password: '' })
    } catch (requestError) {
      setAuthError(requestError.response?.data?.error || 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    await api.post('/admin/logout').catch(() => {})
    setAdmin(null)
    setConversation(null)
    setMessages([])
    setSelectedId(null)
    setConversations([])
  }

  async function sendReply(event) {
    event.preventDefault()
    const body = reply.trim()
    if (!body || !selectedId || busy) return
    setBusy(true)
    setError('')
    try {
      await api.post(`/admin/conversations/${selectedId}/messages`, { body })
      setReply('')
      await Promise.all([refreshMessages(), refreshConversations()])
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Reply could not be sent.')
    } finally {
      setBusy(false)
    }
  }

  async function updateStatus(status) {
    if (!selectedId) return
    try {
      await api.patch(`/admin/conversations/${selectedId}/status`, { status })
      setConversation((current) => current ? { ...current, status } : current)
      await refreshConversations()
      if (statusFilter !== status) setSelectedId(null)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not update conversation status.')
    }
  }

  if (authLoading) return <main className="admin-loading">Checking admin session…</main>

  if (!admin) {
    return (
      <main className="admin-login-wrap">
        <form className="admin-login-card" onSubmit={login}>
          <div className="eyebrow"><span /> GUARDEXHQ SUPPORT</div>
          <h1>Admin sign in</h1>
          <p>Sign in to view and reply to community support conversations.</p>
          <label htmlFor="admin-email">Admin email</label>
          <input id="admin-email" autoComplete="username" onChange={(event) => setCredentials({ ...credentials, email: event.target.value })} required type="email" value={credentials.email} />
          <label htmlFor="admin-password">Password</label>
          <input id="admin-password" autoComplete="current-password" onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} required type="password" value={credentials.password} />
          {authError && <p className="admin-error" role="alert">{authError}</p>}
          <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Signing in…' : 'Sign in'}</button>
          <a href="/">Return to GuardexHQ</a>
        </form>
      </main>
    )
  }

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <div><div className="eyebrow"><span /> GUARDEXHQ SUPPORT</div><h1>Message inbox</h1></div>
        <div className="admin-account"><span>{admin.name}<small>{admin.email}</small></span><button type="button" onClick={logout}>Sign out</button></div>
      </header>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-workspace">
        <aside className="admin-conversation-list">
          <div className="admin-list-head"><strong>Conversations</strong><span>{conversations.length}</span></div>
          <div className="admin-filter-tabs">
            {['open', 'closed'].map((status) => <button className={statusFilter === status ? 'selected' : ''} key={status} onClick={() => { setStatusFilter(status); setSelectedId(null); setConversation(null); setMessages([]) }} type="button">{status === 'open' ? 'Open' : 'Closed'}</button>)}
          </div>
          {conversations.length === 0 ? <p className="admin-empty-list">No {statusFilter} conversations.</p> : conversations.map((item) => (
            <button className={`admin-conversation-item${selectedId === item.id ? ' active' : ''}`} key={item.id} onClick={() => setSelectedId(item.id)} type="button">
              <span className="admin-conversation-meta"><strong>{item.visitorName}</strong><time>{new Date(item.updatedAt).toLocaleString()}</time></span>
              <span className="admin-conversation-email">{item.visitorEmail}</span>
              <span className="admin-conversation-preview">{item.lastMessage || 'Conversation started'}</span>
            </button>
          ))}
        </aside>
        <section className="admin-thread">
          {!selectedId ? <div className="admin-empty-thread">Choose a conversation to read and reply.</div> : (
            <>
              <header className="admin-thread-head">
                <div><h2>{conversation?.visitorName || 'Loading conversation…'}</h2><p>{conversation?.visitorEmail}</p></div>
                {conversation && <button type="button" onClick={() => updateStatus(conversation.status === 'open' ? 'closed' : 'open')}>{conversation.status === 'open' ? 'Close conversation' : 'Reopen conversation'}</button>}
              </header>
              <div className="admin-thread-messages" aria-live="polite">
                {messages.map((item) => <article className={`admin-message ${item.senderRole === 'admin' ? 'from-admin' : ''}`} key={item.id}>
                  <div><strong>{item.senderName}</strong><time>{new Date(item.createdAt).toLocaleString()}</time></div><p>{item.body}</p>
                </article>)}
              </div>
              {conversation?.status === 'open' ? <form className="admin-reply-form" onSubmit={sendReply}>
                <textarea maxLength="4000" onChange={(event) => setReply(event.target.value)} placeholder="Write a reply…" value={reply} />
                <button className="button button-primary" disabled={!reply.trim() || busy} type="submit">Send reply</button>
              </form> : <p className="admin-closed-note">This conversation is closed.</p>}
            </>
          )}
        </section>
      </div>
    </main>
  )
}

export default Admin
