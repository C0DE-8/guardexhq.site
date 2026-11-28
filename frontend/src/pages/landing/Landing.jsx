import communityGathering from '../../assets/photos/community-gathering.jpg'
import communityConversation from '../../assets/photos/community-conversation.jpg'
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

function HeroArtwork() {
  return (
    <div className="hero-art" aria-label="Illustration of a welcoming neighborhood" role="img">
      <div className="art-sun" />
      <div className="art-label"><span /> COMMUNITY FIRST</div>
      <svg className="neighborhood-art" viewBox="0 0 600 480" aria-hidden="true">
        <path className="art-ground" d="M0 365c91-44 157-34 235-9 102 32 191-7 365-26v150H0z" />
        <path className="building building-back" d="M46 239h99v145H46zM62 205h66v34H62z" />
        <path className="building-window" d="M61 258h22v28H61zm45 0h22v28h-22zm-45 47h22v28H61zm45 0h22v28h-22z" />
        <path className="building building-mid" d="M393 222h133v174H393zM412 189h95v33h-95z" />
        <path className="building-window" d="M412 241h24v29h-24zm43 0h24v29h-24zm43 0h13v29h-13zm-86 48h24v29h-24zm43 0h24v29h-24zm43 0h13v29h-13z" />
        <path className="house" d="m155 299 76-64 78 64v110H155z" />
        <path className="house-roof" d="m143 303 88-76 90 76-12 14-78-66-77 66z" />
        <path className="house-door" d="M211 340h37v69h-37z" />
        <path className="house-window" d="M170 323h27v29h-27zm71 0h27v29h-27z" />
        <path className="tree-trunk" d="M90 339h10v45H90zm420 10h10v42h-10z" />
        <circle className="tree" cx="95" cy="324" r="27" />
        <circle className="tree tree-light" cx="514" cy="331" r="33" />
        <path className="pathway" d="M248 409c14-20 27-27 38-31 13 4 27 16 40 31l52 71H197z" />
        <circle className="badge-circle" cx="302" cy="139" r="61" />
        <path className="badge-shield" d="m302 94 32 11v26c0 21-14 37-32 47-18-10-32-26-32-47v-26z" />
        <path className="badge-check" d="m289 131 9 9 19-21" />
        <path className="art-spark" d="M415 108v17m-8.5-8.5h17M185 116v12m-6-6h12" />
      </svg>
      <div className="art-caption">
        <span className="caption-icon">✳</span>
        <span><strong>People first.</strong><small>Safety starts with connection.</small></span>
      </div>
    </div>
  )
}

function Landing({ onNavigate }) {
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
          <h1>Here for you.<br /><span>Here for each other.</span></h1>
          <p className="hero-description">
            A safer community begins with a conversation. Connect with our team, find local resources, and get the support you need.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="/contact" onClick={(event) => onNavigate(event, '/contact')}>
              Talk to an officer <span aria-hidden="true">↗</span>
            </a>
            <a className="text-link" href="#services">Explore services <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-note">
            <div className="avatar-stack" aria-hidden="true"><span>J</span><span>M</span><span>A</span></div>
            <p><strong>Real people, ready to help.</strong><br />Our community team is just a message away.</p>
          </div>
        </div>
        <Reveal as="div" className="hero-art-wrap" direction="right">
          <HeroArtwork />
        </Reveal>
      </section>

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
