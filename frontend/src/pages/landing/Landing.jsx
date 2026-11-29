import { useEffect, useState } from 'react'
import communityGathering from '../../assets/photos/community-gathering.jpg'
import communityConversation from '../../assets/photos/community-conversation.jpg'
import communityPolicing from '../../assets/photos/community-policing.png'
import Reveal from '../../components/Reveal.jsx'

const services = [
  {
    number: '01',
    title: 'Get help & information',
    description: 'Speak with a community officer about a question, concern, or local resource.',
    icon: 'chat',
  },
  {
    number: '02',
    title: 'Community programs',
    description: 'Find out about neighborhood events, safety workshops, and ways to get involved.',
    icon: 'people',
  },
  {
    number: '03',
    title: 'Share a concern',
    description: 'Let our team know what is happening in your neighborhood. We are here to listen.',
    icon: 'message',
  },
]

const commitments = [
  ['Listen first', 'Every good conversation starts by hearing what matters to you.'],
  ['Be a good neighbor', 'Stronger communities grow when we show up for one another.'],
  ['Make it easier to connect', 'Clear ways to find information, ask questions, and get support.'],
]

const resourceCards = [
  {
    number: '01',
    title: 'Get to know your neighborhood',
    copy: 'Build connections with neighbors and learn where to find community support.',
    icon: '⌂',
  },
  {
    number: '02',
    title: 'Start a conversation',
    copy: 'Have a question or concern? Reach out to our community team and tell us what is on your mind.',
    icon: '↗',
  },
  {
    number: '03',
    title: 'Stay connected',
    copy: 'Check back for community updates, helpful information, and ways to take part.',
    icon: '✳',
  },
]

const responseSteps = [
  ['01', 'Tell us what you need', 'Ask a question, request a local resource, or share a non-urgent concern.'],
  ['02', 'Connect with the right team', 'We’ll help direct your message to the community team best placed to assist.'],
  ['03', 'Get a clear next step', 'We’ll respond with information, support options, or the right local contact.'],
]

const safetyTips = [
  ['At home', 'Lock doors and windows, use exterior lighting, and ask a trusted neighbor to keep an eye on your home when you travel.', 'HOME SAFETY'],
  ['On the move', 'Stay aware of your surroundings, plan a well-lit route, and let someone you trust know when you expect to arrive.', 'PERSONAL SAFETY'],
  ['Online', 'Pause before sharing personal details or clicking unexpected links. Verify urgent requests through a trusted number or website.', 'DIGITAL SAFETY'],
  ['In an emergency', 'Move to a safer place if you can and call your local emergency number. This site and its chat are not emergency services.', 'URGENT HELP'],
]

function ServiceIcon({ type }) {
  if (type === 'people') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="12" cy="11" r="4" />
        <path d="M4.5 26v-2a7.5 7.5 0 0 1 15 0v2M21 8a4 4 0 0 1 0 8m2 3a6 6 0 0 1 4.5 5.8V26" />
      </svg>
    )
  }
  if (type === 'message') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M5 7.5h22v15H15l-7 5v-5H5z" />
        <path d="M11 13h10M11 17h7" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M5 7.5h22v16H15l-7 4v-4H5z" />
      <path d="M11 13h10M11 17h7" />
    </svg>
  )
}

function Landing({ onNavigate }) {
  const [tips, setTips] = useState(safetyTips)

  useEffect(() => {
    let cancelled = false
    fetch('/api/safety-tips')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!cancelled && Array.isArray(data?.tips) && data.tips.length) {
          setTips(data.tips.map((tip) => [tip.title, tip.summary, tip.category]))
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  return (
    <>
      <div className="notice-bar">
        <span className="notice-icon">i</span>
        <span>For immediate danger, contact your local emergency services.</span>
        <a href="/contact" onClick={(event) => onNavigate(event, '/contact')}>Need non-emergency help? <span aria-hidden="true">→</span></a>
      </div>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span /> YOUR NEIGHBORHOOD. OUR COMMITMENT.</div>
          <h1>Community safety<br /><span>starts with connection.</span></h1>
          <p className="hero-description">
            Get clear, human support from your local community team. Ask a question, share a concern, or find the right resource for what comes next.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="/contact" onClick={(event) => onNavigate(event, '/contact')}>
              Connect with our team <span aria-hidden="true">↗</span>
            </a>
            <a className="text-link" href="#services">Explore services <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-note">
            <div className="avatar-stack" aria-hidden="true"><span>J</span><span>M</span><span>A</span></div>
            <p><strong>A clear next step, from a real person.</strong><br />Our community team is here to listen.</p>
          </div>
        </div>
        <Reveal as="div" className="hero-art-wrap" direction="right">
          <div className="hero-photo-card">
            <img src={communityPolicing} alt="Community police officers speaking with neighbors at a local gathering" />
            <div className="hero-photo-caption"><span className="photo-status-dot" /><span><strong>Here for our community</strong><small>Local support starts with a conversation</small></span></div>
          </div>
        </Reveal>
      </section>

      <Reveal as="section" className="response-section" aria-labelledby="response-title">
        <div className="response-heading">
          <div>
            <div className="eyebrow"><span /> HOW COMMUNITY SUPPORT WORKS</div>
            <h2 id="response-title">A simple path to the right support.</h2>
          </div>
          <p>Getting support should feel straightforward. Here’s what to expect when you reach out.</p>
        </div>
        <div className="response-grid">
          {responseSteps.map(([number, title, copy]) => (
            <article className="response-card" key={number}>
              <span className="response-number">{number}</span>
              <div className="response-card-copy"><h3>{title}</h3><p>{copy}</p></div>
              {number !== '03' && <span className="response-arrow" aria-hidden="true">→</span>}
            </article>
          ))}
        </div>
      </Reveal>

      <Reveal as="section" className="safety-section" aria-labelledby="safety-title">
        <div className="safety-heading">
          <div>
            <div className="eyebrow"><span /> PRACTICAL TIPS FOR EVERYDAY SAFETY</div>
            <h2 id="safety-title">Small steps can make a difference.</h2>
          </div>
          <p>Simple reminders for home, on the move, and online. For an emergency, call your local emergency number.</p>
        </div>
        <div className="safety-grid">
          {tips.map(([title, copy, label], index) => (
            <article className={`safety-card safety-card-${index + 1}`} key={title}>
              <span className="safety-label">{label}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
        <p className="safety-note">General information only. Follow local guidance and contact emergency services for immediate danger.</p>
      </Reveal>

      <Reveal as="section" className="services-section" id="services">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span /> HOW CAN WE HELP?</div>
            <h2>Support, made more accessible.</h2>
          </div>
          <p>Whether you have a question or want to get involved, our team is here to make it easier to connect.</p>
        </div>
        <div className="service-grid">
          {services.map((service) => (
            <Reveal as="a" className="service-card" href="/contact" key={service.number} delay={Number(service.number) * 90} onClick={(event) => onNavigate(event, '/contact')}>
                <span className="service-number">{service.number}</span>
                <span className="service-icon"><ServiceIcon type={service.icon} /></span>
                <strong>{service.title}</strong>
                <span className="service-description">{service.description}</span>
                <span className="card-link">Connect with us <span aria-hidden="true">↗</span></span>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <Reveal as="section" className="community-section" direction="left">
        <div className="community-photo">
          <img
            src={communityGathering}
            alt="Neighbors sitting together and enjoying time outdoors"
            loading="lazy"
          />
          <div className="photo-note">
            <span className="photo-note-mark">✳</span>
            <span><strong>Community is all of us.</strong><small>Every voice belongs.</small></span>
          </div>
        </div>
        <div className="community-copy">
          <div className="eyebrow"><span /> A DIFFERENT KIND OF CONNECTION</div>
          <h2>Trust grows when we show up for one another.</h2>
          <p>GuardexHQ is here to make it easier for people and their local public-safety teams to connect. Start with a question, share what is on your mind, or explore ways to get involved.</p>
          <ul className="commitment-list">
            {commitments.map(([title, copy]) => (
              <li key={title}>
                <span className="commitment-check" aria-hidden="true">✓</span>
                <span><strong>{title}</strong><small>{copy}</small></span>
              </li>
            ))}
          </ul>
          <a className="inline-link" href="/contact" onClick={(event) => onNavigate(event, '/contact')}>
            Get in touch <span aria-hidden="true">↗</span>
          </a>
        </div>
      </Reveal>

      <Reveal as="section" className="resources-section">
        <div className="resources-heading">
          <div>
            <div className="eyebrow"><span /> SMALL STEPS. STRONGER CONNECTIONS.</div>
            <h2>Ways to get involved.</h2>
          </div>
          <p>Community safety is something we build together. Here are a few good places to start.</p>
        </div>
        <div className="resource-grid">
          {resourceCards.map((card, index) => (
            <Reveal as="article" className="resource-card" key={card.number} delay={index * 110}>
              <div className="resource-card-top"><span className="resource-icon">{card.icon}</span><span>{card.number}</span></div>
              <h3>{card.title}</h3>
              <p>{card.copy}</p>
              <a href="/contact" onClick={(event) => onNavigate(event, '/contact')}>Talk with our team <span aria-hidden="true">→</span></a>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <Reveal as="section" className="conversation-section" direction="right">
        <div className="conversation-image">
          <img
            src={communityConversation}
            alt="Friends and neighbors sharing a moment together outdoors"
            loading="lazy"
          />
          <span className="image-badge"><span className="online-dot" /> A friendly place to start</span>
        </div>
        <div className="conversation-copy">
          <div className="eyebrow"><span /> NO QUESTION IS TOO SMALL</div>
          <h2>Real conversations.<br /><span>Right here.</span></h2>
          <p>Choose an available community officer and start a chat. Share only what you feel comfortable sharing—we’ll take it one step at a time.</p>
          <a className="button button-primary" href="/contact" onClick={(event) => onNavigate(event, '/contact')}>
            Meet the team <span aria-hidden="true">↗</span>
          </a>
          <small className="conversation-disclaimer">For immediate danger, contact your local emergency services.</small>
        </div>
      </Reveal>

      <Reveal as="section" className="connect-banner">
        <div className="banner-mark" aria-hidden="true">✳</div>
        <div>
          <div className="eyebrow">A GOOD PLACE TO START</div>
          <h2>Let’s talk about what matters to you.</h2>
          <p>Choose an available community officer and start a conversation.</p>
        </div>
        <a className="button button-light" href="/contact" onClick={(event) => onNavigate(event, '/contact')}>
          Meet the team <span aria-hidden="true">→</span>
        </a>
      </Reveal>
    </>
  )
}

export default Landing
