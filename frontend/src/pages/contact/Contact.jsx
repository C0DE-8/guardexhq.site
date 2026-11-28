import { useState } from 'react'
import ChatPanel from '../../components/ChatPanel.jsx'

const officers = [
  {
    initials: 'JM',
    name: 'Jordan Miller',
    role: 'Community Liaison',
    detail: 'Neighborhood questions & local resources',
    color: 'sage',
  },
  {
    initials: 'AK',
    name: 'Avery Kim',
    role: 'Youth & Family Officer',
    detail: 'Youth programs, family support & outreach',
    color: 'sand',
  },
  {
    initials: 'TC',
    name: 'Taylor Chen',
    role: 'Community Safety Officer',
    detail: 'Safety concerns & community initiatives',
    color: 'blue',
  },
]

function Contact() {
  const [activeOfficer, setActiveOfficer] = useState(null)

  return (
    <div className="contact-page">
      <section className="contact-intro">
        <div className="eyebrow"><span /> WE’RE HERE TO LISTEN</div>
        <h1>A conversation can<br /><span>make a difference.</span></h1>
        <p>Connect with the GuardexHQ community team. Whether you have a question, need a resource, or just want to reach out, we’re here to listen.</p>
        <div className="availability-note"><span className="online-dot" /> Officers online now <span className="availability-divider">·</span> Usually replies in a few minutes</div>
      </section>

      <section className="officers-section" aria-labelledby="officers-title">
        <div className="officers-heading">
          <div>
            <h2 id="officers-title">Meet the team</h2>
            <p>Pick the person who can best help with your question.</p>
          </div>
          <span className="online-count"><span className="online-dot" /> 3 available</span>
        </div>

        <div className="officer-list">
          {officers.map((officer) => (
            <article className="officer-card" key={officer.initials}>
              <div className={`officer-avatar avatar-${officer.color}`} aria-hidden="true">{officer.initials}</div>
              <div className="officer-info">
                <div className="officer-name-row">
                  <h3>{officer.name}</h3>
                  <span className="status-pill"><span /> Online</span>
                </div>
                <span className="officer-role">{officer.role}</span>
                <p>{officer.detail}</p>
              </div>
              <button className="chat-button" type="button" onClick={() => setActiveOfficer(officer)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v12H11l-5 3v-3H4z" /><path d="M8 10h8m-8 3h5" /></svg>
                Chat now <span aria-hidden="true">↗</span>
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
