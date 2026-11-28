import { useEffect, useRef, useState } from 'react'

function Reveal({ as: Element = 'div', className = '', delay = 0, direction = 'up', children, ...props }) {
  const elementRef = useRef(null)
  const [isVisible, setIsVisible] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const element = elementRef.current
    if (!element) return undefined

    if (typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true)
        observer.unobserve(entry.target)
      }
    }, { rootMargin: '0px 0px -56px 0px', threshold: 0.08 })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <Element
      {...props}
      className={`reveal reveal-${direction}${isVisible ? ' is-visible' : ''}${className ? ` ${className}` : ''}`}
      ref={elementRef}
      style={{ '--reveal-delay': `${delay}ms`, ...props.style }}
    >
      {children}
    </Element>
  )
}

export default Reveal
