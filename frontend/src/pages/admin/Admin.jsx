import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../../lib/api.js'

function Admin() {
  const [admin, setAdmin] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('open')
  const [conversations, setConversations] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [conversation, setConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [reply, setReply] = useState('')
  const [replyImage, setReplyImage] = useState(null)
  const [replyImagePreview, setReplyImagePreview] = useState('')
  const replyImagePreviewUrl = useRef('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [activeView, setActiveView] = useState('inbox')
  const [profile, setProfile] = useState({ name: '', email: '', currentPassword: '', newPassword: '' })
  const [profileError, setProfileError] = useState('')
  const [profileSaved, setProfileSaved] = useState(false)
  const [tips, setTips] = useState([])
  const [tipForm, setTipForm] = useState(null)
  const [tipError, setTipError] = useState('')
  const [tipSaved, setTipSaved] = useState(false)
  const [team, setTeam] = useState([])
  const [teamForm, setTeamForm] = useState(null)
  const [teamError, setTeamError] = useState('')
  const [teamSaved, setTeamSaved] = useState(false)
  const [teamDeleteTarget, setTeamDeleteTarget] = useState(null)

  useEffect(() => () => {
    if (replyImagePreviewUrl.current) URL.revokeObjectURL(replyImagePreviewUrl.current)
  }, [])

  useEffect(() => {
    if (!deleteDialogOpen && !teamDeleteTarget) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape' && !busy) {
        setDeleteDialogOpen(false)
        setTeamDeleteTarget(null)
      }
      if (event.key === 'Tab') {
        const dialog = document.querySelector('.admin-confirm-modal')
        const buttons = dialog?.querySelectorAll('button:not([disabled])')
        if (!buttons?.length) return
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [busy, deleteDialogOpen, teamDeleteTarget])

  function chooseReplyImage(file) {
    if (replyImagePreviewUrl.current) URL.revokeObjectURL(replyImagePreviewUrl.current)
    replyImagePreviewUrl.current = file ? URL.createObjectURL(file) : ''
    setReplyImagePreview(replyImagePreviewUrl.current)
    setReplyImage(file)
  }

  useEffect(() => {
    let active = true
    api.get('/admin/session')
      .then(({ data }) => {
        if (!active) return
        if (!data?.admin) {
          window.location.replace('/admin/auth')
          return
        }
        setAdmin(data.admin)
        if (data.admin.mustChangePassword) setActiveView('account')
      })
      .catch((requestError) => {
        if (!active) return
        if (requestError.response?.status === 401) window.location.replace('/admin/auth')
        else setError(requestError.response?.data?.error || 'Could not check admin session.')
      })
      .finally(() => { if (active) setAuthLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!admin) return undefined
    let active = true
    api.get('/admin/profile').then(({ data }) => {
      if (active) setProfile((current) => ({ ...current, name: data.admin.name, email: data.admin.email }))
    }).catch((requestError) => {
      if (active) setProfileError(requestError.response?.data?.error || 'Could not load admin profile.')
    })
    return () => { active = false }
  }, [admin])

  useEffect(() => {
    if (!admin || activeView !== 'safety') return undefined
    let active = true
    api.get('/admin/safety-tips').then(({ data }) => {
      if (active) setTips(data.tips)
    }).catch((requestError) => {
      if (active) setTipError(requestError.response?.data?.error || 'Could not load safety tips.')
    })
    return () => { active = false }
  }, [activeView, admin])

  useEffect(() => {
    if (!admin || activeView !== 'team') return undefined
    let active = true
    api.get('/admin/team').then(({ data }) => {
      if (active) setTeam(data.members || [])
    }).catch((requestError) => {
      if (active) setTeamError(requestError.response?.data?.error || 'Could not load team members.')
    })
    return () => { active = false }
  }, [activeView, admin])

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

  async function logout() {
    await api.post('/admin/logout').catch(() => {})
    setAdmin(null)
    setActiveView('inbox')
    setConversation(null)
    setMessages([])
    setSelectedId(null)
    setConversations([])
  }

  async function sendReply(event) {
    event.preventDefault()
    const body = reply.trim()
    if ((!body && !replyImage) || !selectedId || busy) return
    setBusy(true)
    setError('')
    try {
      if (replyImage) {
        const form = new FormData()
        form.append('image', replyImage)
        form.append('body', body)
        await api.post(`/admin/conversations/${selectedId}/images`, form)
      } else {
        await api.post(`/admin/conversations/${selectedId}/messages`, { body })
      }
      setReply('')
      chooseReplyImage(null)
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

  async function deleteConversation() {
    if (!selectedId || busy) return
    const deletedId = selectedId
    setBusy(true)
    setError('')
    try {
      await api.delete(`/admin/conversations/${deletedId}`)
      const remaining = conversations.filter((item) => item.id !== deletedId)
      setConversations(remaining)
      setSelectedId(remaining[0]?.id ?? null)
      setConversation(null)
      setMessages([])
      setDeleteDialogOpen(false)
      await refreshConversations()
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not delete this conversation.')
    } finally {
      setBusy(false)
    }
  }

  async function saveProfile(event) {
    event.preventDefault()
    setProfileError('')
    setProfileSaved(false)
    setBusy(true)
    try {
      const { data } = await api.patch('/admin/profile', profile)
      setAdmin(data.admin)
      setProfile((current) => ({ ...current, ...data.admin, currentPassword: '', newPassword: '' }))
      setProfileSaved(true)
    } catch (requestError) {
      setProfileError(requestError.response?.data?.error || 'Could not update your account.')
    } finally {
      setBusy(false)
    }
  }

  function newTip() {
    setTipSaved(false)
    setTipError('')
    setTipForm({ id: null, title: '', summary: '', category: '', sortOrder: tips.length + 1, isPublished: true })
  }

  async function saveTip(event) {
    event.preventDefault()
    if (!tipForm) return
    setBusy(true)
    setTipError('')
    setTipSaved(false)
    try {
      const path = tipForm.id ? `/admin/safety-tips/${tipForm.id}` : '/admin/safety-tips'
      const { data } = tipForm.id ? await api.patch(path, tipForm) : await api.post(path, tipForm)
      setTips((current) => {
        const next = tipForm.id ? current.map((tip) => tip.id === data.tip.id ? data.tip : tip) : [...current, data.tip]
        return next.sort((a, b) => Number(a.sortOrder) - Number(b.sortOrder) || Number(a.id) - Number(b.id))
      })
      setTipForm(null)
      setTipSaved(true)
    } catch (requestError) {
      setTipError(requestError.response?.data?.error || 'Could not save this safety tip.')
    } finally {
      setBusy(false)
    }
  }

  function newTeamMember() {
    setTeamSaved(false)
    setTeamError('')
    setTeamForm({ id: null, name: '', role: '', detail: '', color: 'sage', sortOrder: team.length + 1 })
  }

  async function saveTeamMember(event) {
    event.preventDefault()
    if (!teamForm) return
    setBusy(true)
    setTeamError('')
    setTeamSaved(false)
    try {
      const path = teamForm.id ? `/admin/team/${teamForm.id}` : '/admin/team'
      const { data } = teamForm.id ? await api.patch(path, teamForm) : await api.post(path, teamForm)
      setTeam((current) => {
        const next = teamForm.id ? current.map((item) => item.id === data.member.id ? data.member : item) : [...current, data.member]
        return next.sort((a, b) => Number(a.sortOrder) - Number(b.sortOrder) || Number(a.id) - Number(b.id))
      })
      setTeamForm(null)
      setTeamSaved(true)
    } catch (requestError) {
      setTeamError(requestError.response?.data?.error || 'Could not save this team member.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteTeamMember() {
    if (!teamDeleteTarget || busy) return
    setBusy(true)
    setTeamError('')
    try {
      await api.delete(`/admin/team/${teamDeleteTarget.id}`)
      setTeam((current) => current.filter((item) => item.id !== teamDeleteTarget.id))
      setTeamDeleteTarget(null)
    } catch (requestError) {
      setTeamError(requestError.response?.data?.error || 'Could not delete this team member.')
    } finally {
      setBusy(false)
    }
  }

  if (authLoading) return <main className="admin-loading">Checking admin session…</main>

  if (!admin) return <main className="admin-loading">{authLoading ? 'Checking admin session…' : <a href="/admin/auth">Continue to admin sign in</a>}</main>

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <div><div className="eyebrow"><span /> GUARDEXHQ SUPPORT</div><h1>Admin dashboard</h1></div>
        <div className="admin-account"><span>{admin.name}<small>{admin.email}</small></span><button type="button" onClick={logout}>Sign out</button></div>
      </header>
      <nav className="admin-nav" aria-label="Admin dashboard">
        {[['inbox', 'Inbox'], ['safety', 'Safety tips'], ['team', 'Meet the team'], ['account', 'Account']].map(([view, label]) => (
          <button className={activeView === view ? 'active' : ''} disabled={admin.mustChangePassword && view !== 'account'} key={view} onClick={() => setActiveView(view)} type="button">{label}</button>
        ))}
      </nav>
      {admin.mustChangePassword && <p className="admin-force-password">Change the temporary password before using the support dashboard.</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {activeView === 'account' ? (
        <section className="admin-settings-card">
          <div className="admin-settings-heading"><div><div className="eyebrow"><span /> ACCOUNT SETTINGS</div><h2>Update admin information</h2><p>Manage the email and password used to access this inbox.</p></div></div>
          <form className="admin-profile-form" onSubmit={saveProfile}>
            <label htmlFor="profile-name">Display name</label>
            <input id="profile-name" autoComplete="name" maxLength="120" onChange={(event) => setProfile({ ...profile, name: event.target.value })} required value={profile.name} />
            <label htmlFor="profile-email">Admin email</label>
            <input id="profile-email" autoComplete="email" maxLength="254" onChange={(event) => setProfile({ ...profile, email: event.target.value })} required type="email" value={profile.email} />
            <label htmlFor="profile-current-password">Current password</label>
            <input id="profile-current-password" autoComplete="current-password" onChange={(event) => setProfile({ ...profile, currentPassword: event.target.value })} required type="password" value={profile.currentPassword} />
            <label htmlFor="profile-new-password">{admin.mustChangePassword ? 'New password (required)' : 'New password (optional)'}</label>
            <input id="profile-new-password" autoComplete="new-password" minLength="8" onChange={(event) => setProfile({ ...profile, newPassword: event.target.value })} required={admin.mustChangePassword} type="password" value={profile.newPassword} />
            <small>Use at least 8 characters. Leave the new password empty to keep the current one.</small>
            {profileError && <p className="admin-error" role="alert">{profileError}</p>}
            {profileSaved && <p className="admin-success" role="status">Admin information updated.</p>}
            <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save changes'}</button>
          </form>
        </section>
      ) : activeView === 'safety' ? (
        <section className="admin-settings-card admin-tips-card">
          <div className="admin-settings-heading"><div><div className="eyebrow"><span /> PUBLIC CONTENT</div><h2>Safety tips</h2><p>Published tips appear on the public GuardexHQ homepage.</p></div><button className="button button-primary" onClick={newTip} type="button">Add tip <span aria-hidden="true">+</span></button></div>
          {tipError && <p className="admin-error" role="alert">{tipError}</p>}
          {tipSaved && <p className="admin-success" role="status">Safety tip saved.</p>}
          {tipForm && <form className="admin-tip-form" onSubmit={saveTip}>
            <h3>{tipForm.id ? 'Edit safety tip' : 'Add a safety tip'}</h3>
            <label htmlFor="tip-title">Title</label><input id="tip-title" maxLength="180" onChange={(event) => setTipForm({ ...tipForm, title: event.target.value })} required value={tipForm.title} />
            <label htmlFor="tip-category">Category</label><input id="tip-category" maxLength="80" onChange={(event) => setTipForm({ ...tipForm, category: event.target.value })} required value={tipForm.category} />
            <label htmlFor="tip-summary">Tip text</label><textarea id="tip-summary" maxLength="4000" onChange={(event) => setTipForm({ ...tipForm, summary: event.target.value })} required value={tipForm.summary} />
            <div className="admin-tip-form-row"><label>Display order<input min="0" onChange={(event) => setTipForm({ ...tipForm, sortOrder: event.target.value })} type="number" value={tipForm.sortOrder} /></label><label className="admin-checkbox"><input checked={tipForm.isPublished} onChange={(event) => setTipForm({ ...tipForm, isPublished: event.target.checked })} type="checkbox" /> Publish on homepage</label></div>
            <div className="admin-tip-form-actions"><button className="button button-primary" disabled={busy} type="submit">Save tip</button><button onClick={() => setTipForm(null)} type="button">Cancel</button></div>
          </form>}
          <div className="admin-tip-list">{tips.map((tip) => <article className="admin-tip-row" key={tip.id}>
            <div><span className={`admin-tip-status ${tip.isPublished ? 'published' : ''}`}>{tip.isPublished ? 'Published' : 'Draft'}</span><h3>{tip.title}</h3><p>{tip.summary}</p><small>{tip.category} · Order {tip.sortOrder}</small></div>
            <button onClick={() => { setTipSaved(false); setTipError(''); setTipForm({ ...tip, isPublished: Boolean(tip.isPublished) }) }} type="button">Edit</button>
          </article>)}</div>
        </section>
      ) : activeView === 'team' ? (
        <section className="admin-settings-card admin-tips-card">
          <div className="admin-settings-heading">
            <div><div className="eyebrow"><span /> PUBLIC CONTACT PAGE</div><h2>Meet the team</h2><p>Manage the people and support areas shown on the public contact page.</p></div>
            <button className="button button-primary" onClick={newTeamMember} type="button">Add team member <span aria-hidden="true">+</span></button>
          </div>
          {teamError && <p className="admin-error" role="alert">{teamError}</p>}
          {teamSaved && <p className="admin-success" role="status">Team member saved.</p>}
          {teamForm && <form className="admin-tip-form" onSubmit={saveTeamMember}>
            <h3>{teamForm.id ? 'Update team member' : 'Add a team member'}</h3>
            <label htmlFor="team-name">Name</label><input id="team-name" autoComplete="name" maxLength="120" onChange={(event) => setTeamForm({ ...teamForm, name: event.target.value })} required value={teamForm.name} />
            <label htmlFor="team-role">Role</label><input id="team-role" maxLength="100" onChange={(event) => setTeamForm({ ...teamForm, role: event.target.value })} required value={teamForm.role} />
            <label htmlFor="team-detail">Description</label><input id="team-detail" maxLength="240" onChange={(event) => setTeamForm({ ...teamForm, detail: event.target.value })} required value={teamForm.detail} />
            <div className="admin-tip-form-row">
              <label htmlFor="team-color">Avatar color<select id="team-color" onChange={(event) => setTeamForm({ ...teamForm, color: event.target.value })} value={teamForm.color}><option value="sage">Sage</option><option value="sand">Sand</option><option value="blue">Blue</option></select></label>
              <label>Display order<input min="0" onChange={(event) => setTeamForm({ ...teamForm, sortOrder: event.target.value })} type="number" value={teamForm.sortOrder} /></label>
            </div>
            <div className="admin-tip-form-actions"><button className="button button-primary" disabled={busy} type="submit">Save member</button><button onClick={() => setTeamForm(null)} type="button">Cancel</button></div>
          </form>}
          <div className="admin-tip-list">{team.map((member) => <article className="admin-tip-row" key={member.id}>
            <div><span className="admin-tip-status published">Team member</span><h3>{member.name}</h3><p><strong>{member.role}</strong><br />{member.detail}</p><small>Display order {member.sortOrder}</small></div>
            <div className="admin-team-row-actions">
              <button onClick={() => { setTeamSaved(false); setTeamError(''); setTeamForm({ ...member }) }} type="button">Edit</button>
              <button className="admin-team-delete" onClick={() => { setTeamError(''); setTeamDeleteTarget(member) }} type="button">Delete</button>
            </div>
          </article>)}</div>
        </section>
      ) : <div className="admin-workspace">
        <aside className="admin-conversation-list">
          <div className="admin-list-head"><strong>Conversations</strong><span>{conversations.length}</span></div>
          <div className="admin-filter-tabs">
            {['open', 'closed'].map((status) => <button className={statusFilter === status ? 'selected' : ''} key={status} onClick={() => { setStatusFilter(status); setSelectedId(null); setConversation(null); setMessages([]) }} type="button">{status === 'open' ? 'Open' : 'Closed'}</button>)}
          </div>
          {conversations.length === 0 ? <p className="admin-empty-list">No {statusFilter} conversations.</p> : conversations.map((item) => (
            <button className={`admin-conversation-item${selectedId === item.id ? ' active' : ''}`} key={item.id} onClick={() => { setSelectedId(item.id); setConversation(null); setMessages([]) }} type="button">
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
                {conversation && <div className="admin-thread-actions">
                  <button type="button" onClick={() => updateStatus(conversation.status === 'open' ? 'closed' : 'open')}>{conversation.status === 'open' ? 'Close conversation' : 'Reopen conversation'}</button>
                  <button className="admin-delete-button" disabled={busy} type="button" onClick={() => setDeleteDialogOpen(true)}>Delete</button>
                </div>}
              </header>
              <div className="admin-thread-messages" aria-live="polite">
                {messages.map((item) => <article className={`admin-message ${item.senderRole === 'admin' ? 'from-admin' : ''}`} key={item.id}>
                  <div><strong>{item.senderName}</strong><time>{new Date(item.createdAt).toLocaleString()}</time></div>
                  {item.body && <p>{item.body}</p>}
                  {item.imageUrl && <a href={item.imageUrl} target="_blank" rel="noreferrer"><img className="admin-chat-image" src={item.imageUrl} alt={item.imageName || 'Image shared in chat'} loading="lazy" /></a>}
                </article>)}
              </div>
              {conversation?.status === 'open' ? <form className="admin-reply-form" onSubmit={sendReply}>
                <div className="admin-reply-fields">
                  {replyImagePreview && <div className="chat-image-preview"><img src={replyImagePreview} alt="Selected image preview" /><button type="button" onClick={() => chooseReplyImage(null)} aria-label="Remove selected image">×</button></div>}
                  <textarea maxLength="4000" onChange={(event) => setReply(event.target.value)} placeholder="Write a reply…" value={reply} />
                  <label className="admin-image-attach">Attach image<input accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file && file.size > 8 * 1024 * 1024) setError('Images must be 8 MB or smaller.')
                    else if (file) { setError(''); chooseReplyImage(file) }
                    event.target.value = ''
                  }} type="file" /></label>
                </div>
                <button className="button button-primary" disabled={(!reply.trim() && !replyImage) || busy} type="submit">Send reply</button>
              </form> : <p className="admin-closed-note">This conversation is closed.</p>}
            </>
          )}
        </section>
      </div>}
      {deleteDialogOpen && <div className="admin-modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) setDeleteDialogOpen(false)
      }}>
        <section className="admin-confirm-modal" id="delete-chat-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-chat-title" aria-describedby="delete-chat-description">
          <span className="admin-modal-icon" aria-hidden="true">!</span>
          <div className="eyebrow"><span /> CONVERSATION</div>
          <h2 id="delete-chat-title">Delete this chat?</h2>
          <p id="delete-chat-description">This permanently deletes the conversation and its shared images. You can close the chat instead if you may need it later.</p>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <div className="admin-modal-actions">
            <button autoFocus className="admin-modal-cancel" disabled={busy} onClick={() => setDeleteDialogOpen(false)} type="button">Keep conversation</button>
            <button className="admin-modal-delete" disabled={busy} onClick={deleteConversation} type="button">{busy ? 'Deleting…' : 'Delete chat'}</button>
          </div>
        </section>
      </div>}
      {teamDeleteTarget && <div className="admin-modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) setTeamDeleteTarget(null)
      }}>
        <section className="admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-member-title" aria-describedby="delete-member-description">
          <span className="admin-modal-icon" aria-hidden="true">!</span>
          <div className="eyebrow"><span /> PUBLIC CONTACT PAGE</div>
          <h2 id="delete-member-title">Remove {teamDeleteTarget.name}?</h2>
          <p id="delete-member-description">This person will no longer appear in Meet the team. You can add them again later.</p>
          {teamError && <p className="admin-error" role="alert">{teamError}</p>}
          <div className="admin-modal-actions">
            <button autoFocus className="admin-modal-cancel" disabled={busy} onClick={() => setTeamDeleteTarget(null)} type="button">Keep member</button>
            <button className="admin-modal-delete" disabled={busy} onClick={deleteTeamMember} type="button">{busy ? 'Removing…' : 'Remove member'}</button>
          </div>
        </section>
      </div>}
    </main>
  )
}

export default Admin
