import { useEffect, useState } from 'react'
import Contact from './pages/contact/Contact.jsx'
import Landing from './pages/landing/Landing.jsx'
import Admin from './pages/admin/Admin.jsx'
import AdminAuth from './pages/admin/AdminAuth.jsx'
import NotFound from './pages/NotFound.jsx'
import SiteFooter from './components/SiteFooter.jsx'
import SiteHeader from './components/SiteHeader.jsx'
import './App.css'

function App() {
  const [path, setPath] = useState(window.location.pathname)

  useEffect(() => {
    function handlePopState() {
      setPath(window.location.pathname)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function navigate(event, destination) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    window.history.pushState({}, '', destination)
    setPath(window.location.pathname)
    if (window.location.hash) {
      requestAnimationFrame(() => {
        document.querySelector(window.location.hash)?.scrollIntoView({ behavior: 'smooth' })
      })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const isContactPage = path === '/contact' || path === '/contact/'
  const isAdminPage = path === '/admin/dashboard' || path === '/admin/dashboard/'
  const isAdminAuthPage = path === '/admin/auth' || path === '/admin/auth/'

  if (isAdminAuthPage) return <AdminAuth />
  if (isAdminPage) return <Admin />
  if (path !== '/' && path !== '/contact' && path !== '/contact/') return <NotFound />

  return (
    <>
      <SiteHeader isContactPage={isContactPage} onNavigate={navigate} />
      <main>
        {isContactPage ? (
          <Contact />
        ) : (
          <Landing onNavigate={navigate} />
        )}
      </main>
      <SiteFooter onNavigate={navigate} />
    </>
  )
}

export default App
