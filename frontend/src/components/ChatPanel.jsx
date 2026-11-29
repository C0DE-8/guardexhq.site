import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../lib/api.js'

function ChatPanel({ officer, onClose }) {
  const [visitor, setVisitor] = useState(null)
  const [messages, setMessages] = useState([])
  const [conversation, setConversation] = useState(null)
  const [identity, setIdentity] = useState({ name: '', email: '' })
  const [message, setMessage] = useState('')
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const imagePreviewUrl = useRef('')
  const visitorRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => {
    if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current)
  }, [])

  function chooseImage(file) {
    if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current)
    imagePreviewUrl.current = file ? URL.createObjectURL(file) : ''
    setImagePreview(imagePreviewUrl.current)
    setSelectedImage(file)
  }

  const refreshMessages = useCallback(async () => {
    try {
      const { data } = await api.get('/support/messages')
      setConversation(data.conversation)
      setMessages(data.messages || [])
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        setIdentity({ name: visitorRef.current?.name || '', email: visitorRef.current?.email || '' })
        visitorRef.current = null
        setVisitor(null)
        setConversation(null)
        setMessages([])
        setError('Your support session expired. Confirm your details to start a new chat.')
      }
      throw requestError
    }
  }, [])

  useEffect(() => {
    let active = true
    api.get('/support/session')
      .then(async ({ data }) => {
        if (!active) return
        visitorRef.current = data.visitor
        setVisitor(data.visitor)
        await refreshMessages()
      })
      .catch((requestError) => {
        if (active && requestError.response?.status !== 401) setError(requestError.response?.data?.error || 'Support chat is unavailable right now.')
      })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [refreshMessages])

  useEffect(() => {
    if (!visitor) return undefined
    const timer = window.setInterval(() => {
      refreshMessages().catch(() => {})
    }, 3000)
    return () => window.clearInterval(timer)
  }, [visitor, refreshMessages])

  async function startSession(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/support/session', identity)
      visitorRef.current = data.visitor
      setVisitor(data.visitor)
      await refreshMessages()
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not start your support session.')
    } finally {
      setLoading(false)
    }
  }

  async function startConversation() {
    setError('')
    try {
      await api.post('/support/conversations')
      await refreshMessages()
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not open a conversation.')
    }
  }

  async function sendMessage(event) {
    event.preventDefault()
    const body = message.trim()
    if ((!body && !selectedImage) || sending) return
    setSending(true)
    setError('')
    try {
      if (selectedImage) {
        const form = new FormData()
        form.append('image', selectedImage)
        form.append('body', body)
        await api.post('/support/messages/image', form)
      } else {
        await api.post('/support/messages', { body })
      }
      setMessage('')
      chooseImage(null)
      await refreshMessages()
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        setIdentity({ name: visitorRef.current?.name || '', email: visitorRef.current?.email || '' })
        visitorRef.current = null
        setVisitor(null)
        setConversation(null)
        setMessages([])
        setError('Your support session expired. Confirm your details to start a new chat.')
      } else {
        setError(requestError.response?.data?.error || 'Message could not be sent. Please try again.')
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="chat-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="chat-panel" role="dialog" aria-modal="true" aria-labelledby="chat-title">
        <header className="chat-header">
          <div className="chat-avatar">{officer.initials}</div>
          <div>
            <h2 id="chat-title">GuardexHQ Support</h2>
            <span><i /> Support inbox · {officer.role}</span>
          </div>
          <button className="chat-close" type="button" onClick={onClose} aria-label="Close chat">×</button>
        </header>
        <div className="chat-demo-note">Please don’t share passwords, payment details, or emergency information here.</div>

        {loading ? <div className="chat-state">Connecting to support…</div> : !visitor ? (
          <form className="chat-identity-form" onSubmit={startSession}>
            <strong>Start a support conversation</strong>
            <p>Enter your name and email so our team knows how to follow up. This browser will remember your session.</p>
            <label htmlFor="support-name">Your name</label>
            <input id="support-name" autoComplete="name" maxLength="120" onChange={(event) => setIdentity({ ...identity, name: event.target.value })} required value={identity.name} />
            <label htmlFor="support-email">Email address</label>
            <input id="support-email" autoComplete="email" maxLength="254" onChange={(event) => setIdentity({ ...identity, email: event.target.value })} required type="email" value={identity.email} />
            {error && <p className="chat-error" role="alert">{error}</p>}
            <button className="button button-primary" disabled={loading} type="submit">Continue to chat <span aria-hidden="true">→</span></button>
          </form>
        ) : (
          <>
            <div className="chat-messages" aria-live="polite">
              <div className="chat-time">{visitor.name} · {visitor.email}</div>
              {messages.length === 0 && <p className="chat-empty">Send a message to open a conversation with our support team.</p>}
              {messages.map((item) => (
                <article className={`chat-message ${item.senderRole === 'visitor' ? 'message-you' : 'message-officer'}`} key={item.id}>
                  {item.senderRole === 'admin' && <strong>{item.senderName}: </strong>}
                  {item.body && <p>{item.body}</p>}
                  {item.imageUrl && <a href={item.imageUrl} target="_blank" rel="noreferrer"><img src={item.imageUrl} alt={item.imageName || 'Image shared in chat'} loading="lazy" /></a>}
                </article>
              ))}
              {conversation?.status === 'closed' && <p className="chat-closed-note">This conversation has been closed by the support team.</p>}
            </div>
            {error && <p className="chat-error chat-error-inline" role="alert">{error}</p>}
            {conversation?.status === 'closed' ? (
              <button className="chat-reopen" type="button" onClick={startConversation}>Start a new conversation</button>
            ) : (
              <form className="chat-composer" onSubmit={sendMessage}>
                <div className="chat-composer-main">
                  {imagePreview && <div className="chat-image-preview"><img src={imagePreview} alt="Selected image preview" /><button type="button" onClick={() => chooseImage(null)} aria-label="Remove selected image">×</button></div>}
                  <label className="sr-only" htmlFor="chat-message">Your message</label>
                  <input id="chat-message" maxLength="4000" onChange={(event) => setMessage(event.target.value)} placeholder="Write a message…" value={message} />
                </div>
                <label className="chat-attach-button" aria-label="Attach an image" title="Attach an image">＋<input accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file && file.size > 8 * 1024 * 1024) setError('Images must be 8 MB or smaller.')
                  else if (file) { setError(''); chooseImage(file) }
                  event.target.value = ''
                }} type="file" /></label>
                <button type="submit" aria-label="Send message" disabled={(!message.trim() && !selectedImage) || sending}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 17 8-17 8 3-8-3-8Zm3 8h14" /></svg>
                </button>
              </form>
            )}
          </>
        )}
        {!loading && !visitor && error && <span className="sr-only" role="alert">{error}</span>}
      </section>
    </div>
  )
}

export default ChatPanel
