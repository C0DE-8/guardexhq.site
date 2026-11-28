function ShieldMark() {
  return (
    <svg viewBox="0 0 42 48" aria-hidden="true">
      <path d="M21 2 38 8v14c0 11-7.3 19-17 24C11.3 41 4 33 4 22V8l17-6Z" fill="currentColor" />
      <path d="m21 11 2.8 6.1 6.6.7-4.9 4.5 1.4 6.5-5.9-3.3-5.9 3.3 1.4-6.5-4.9-4.5 6.6-.7L21 11Z" fill="none" stroke="currentColor" />
      <path d="M14 34h14" fill="none" stroke="currentColor" />
    </svg>
  )
}

function SiteHeader({ isContactPage, onNavigate }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="/" onClick={(event) => onNavigate(event, '/')}>
          <span className="brand-mark"><ShieldMark /></span>
          <span className="brand-copy">
            <strong>Guardex<span className="brand-hq">HQ</span></strong>
            <span>COMMUNITY SAFETY</span>
          </span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          <a
            className={!isContactPage ? 'active' : ''}
            href="/"
            onClick={(event) => onNavigate(event, '/')}
          >
            Home
          </a>
          <a href="/#services" onClick={(event) => onNavigate(event, '/#services')}>Services</a>
          <a
            className={isContactPage ? 'active' : ''}
            href="/contact"
            onClick={(event) => onNavigate(event, '/contact')}
          >
            Contact
          </a>
        </nav>

        <a className="header-cta" href="/contact" onClick={(event) => onNavigate(event, '/contact')}>
          <span className="online-dot" />
          <span>Talk to an officer</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  )
}

export default SiteHeader
