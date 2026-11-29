function NotFound() {
  return (
    <main className="not-found-page">
      <a className="not-found-brand" href="/">GUARDEX<span>HQ</span></a>
      <section className="not-found-card">
        <span className="not-found-code">404</span>
        <div className="eyebrow"><span /> THIS PAGE ISN’T HERE</div>
        <h1>Let’s get you<br /><span>back on track.</span></h1>
        <p>The address may be out of date, or the page may have moved. Head back to GuardexHQ to find the right place.</p>
        <a className="button button-primary" href="/">Back to home <span aria-hidden="true">→</span></a>
      </section>
      <p className="not-found-footer">GUARDEXHQ · COMMUNITY SAFETY</p>
    </main>
  )
}

export default NotFound
