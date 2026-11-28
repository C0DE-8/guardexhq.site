import { useState } from 'react'

function ChatPanel({ officer, onClose }) {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([
    { from: 'officer', text: `Hi, I’m ${officer.name.split(' ')[0]}. Thanks for reaching out. How can I help you today?` },
  ])

  function sendMessage(event) {
    event.preventDefault()
    const text = message.trim()
    if (!text) return
    setMessages((currentMessages) => [...currentMessages, { from: 'you', text }])
    setMessage('')
  }

  return (
    <div className="chat-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="chat-panel" role="dialog" aria-modal="true" aria-labelledby="chat-title">
        <header className="chat-header">
          <div className="chat-avatar">{officer.initials}</div>
          <div>
            <h2 id="chat-title">{officer.name}</h2>
            <span><i /> Online · {officer.role}</span>
          </div>
          <button className="chat-close" type="button" onClick={onClose} aria-label="Close chat">×</button>
        </header>
        <div className="chat-demo-note">Preview chat · Messages are not sent to an officer yet</div>
        <div className="chat-messages" aria-live="polite">
          <div className="chat-time">TODAY</div>
          {messages.map((item, index) => (
            <p className={`chat-message ${item.from === 'you' ? 'message-you' : 'message-officer'}`} key={`${item.from}-${index}`}>
              {item.text}
            </p>
          ))}
        </div>
        <form className="chat-composer" onSubmit={sendMessage}>
          <label className="sr-only" htmlFor="chat-message">Your message</label>
          <input
            autoFocus
            id="chat-message"
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write a message..."
            value={message}
          />
          <button type="submit" aria-label="Send message" disabled={!message.trim()}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 17 8-17 8 3-8-3-8Zm3 8h14" /></svg>
          </button>
        </form>
      </section>
    </div>
  )
}

export default ChatPanel
