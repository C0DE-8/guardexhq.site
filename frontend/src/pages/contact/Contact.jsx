import { useEffect, useState } from 'react'
import ChatPanel from '../../components/ChatPanel.jsx'
import api from '../../lib/api.js'

const defaultOfficers = [
  {
    initials: 'CS',
    name: 'Community Support',
    role: 'Community liaison',
    detail: 'Neighborhood questions & local resources',
    color: 'sage',
  },
  {
    initials: 'YF',
    name: 'Youth & Family Support',
    role: 'Family outreach',
    detail: 'Youth programs, family support & outreach',
    color: 'sand',
  },
  {
    initials: 'NS',
    name: 'Neighborhood Safety',
    role: 'Safety initiatives',
    detail: 'Safety concerns & community initiatives',
    color: 'blue',
  },
]

function getInitials(name) {
  return String(name || '').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

function Contact() {
  const [activeOfficer, setActiveOfficer] = useState(null)
  const [officers, setOfficers] = useState(defaultOfficers)

  useEffect(() => {
    let active = true
    api.get('/team').then(({ data }) => {
      if (active && data.members?.length) setOfficers(data.members)
    }).catch(() => {})
    return () => { active = false }
  }, [])

  return (
    <div className="contact-page">
      <section className="contact-intro">
        <div className="eyebrow"><span /> WE’RE HERE TO LISTEN</div>
        <h1>A conversation can<br /><span>make a difference.</span></h1>
        <p>Connect with the GuardexHQ community team. Whether you have a question, need a resource, or just want to reach out, we’re here to listen.</p>
        <div className="availability-note"><span className="online-dot" /> Messages go directly to our support inbox <span className="availability-divider">·</span> Replies appear here</div>
      </section>

      <section className="officers-section" aria-labelledby="officers-title">
        <div className="officers-heading">
          <div>
            <h2 id="officers-title">Meet the team</h2>
            <p>Choose the support area that best fits your question.</p>
          </div>
          <span className="online-count">Support team</span>
        </div>

        <div className="officer-list">
          {officers.map((officer) => (
            <article className="officer-card" key={officer.id || officer.name}>
              <div className={`officer-avatar avatar-${officer.color}`} aria-hidden="true">{officer.initials || getInitials(officer.name)}</div>
              <div className="officer-info">
                <div className="officer-name-row">
                  <h3>{officer.name}</h3>
                </div>
                <span className="officer-role">{officer.role}</span>
                <p>{officer.detail}</p>
              </div>
              <button className="chat-button" type="button" onClick={() => setActiveOfficer({ ...officer, initials: officer.initials || getInitials(officer.name) })}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v12H11l-5 3v-3H4z" /><path d="M8 10h8m-8 3h5" /></svg>
                Message us <span aria-hidden="true">↗</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      <aside className="emergency-card">
        <div className="emergency-symbol" aria-hidden="true">!</div>
        <div>
          <strong>Is someone in immediate danger?</strong>
          <p>This chat is for non-emergency conversations. Contact your local emergency services if you need urgent help.</p>
        </div>
      </aside>

      {activeOfficer && <ChatPanel officer={activeOfficer} onClose={() => setActiveOfficer(null)} />}
    </div>
  )
}

export default Contact
