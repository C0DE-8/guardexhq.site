function SiteFooter({ onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <a className="footer-brand" href="/" onClick={(event) => onNavigate(event, '/')}>
          GUARDEXHQ <span>COMMUNITY SAFETY</span>
        </a>
        <p>Here for our community. Here for each other.</p>
        <div className="footer-links">
          <a href="/" onClick={(event) => onNavigate(event, '/')}>Home</a>
          <a href="/contact" onClick={(event) => onNavigate(event, '/contact')}>Contact</a>
          <a href="/admin/auth" onClick={(event) => onNavigate(event, '/admin/auth')}>Admin</a>
          <span>© 2026 GuardexHQ</span>
        </div>
      </div>
    </footer>
  )
}

export default SiteFooter
