'use client'

import { useRef } from 'react'

function routeForAnchor(href: string): string | null {
  const id = href.toLowerCase().replace(/^#/, '')

  if (id === 'conversa') return '/chat'
  if (id === 'planos') return '/planos'
  if (id === 'entrar') return '/login'
  if (id === 'registro') return '/login?mode=criar'

  if (/^entrar-(mensal|anual|permanente)$/.test(id)) {
    return '/login?next=%2Fplanos'
  }
  if (/^registro-(mensal|anual|permanente)$/.test(id)) {
    return '/login?mode=criar&next=%2Fplanos'
  }

  return null
}

export function InterfaceFrame() {
  const frameRef = useRef<HTMLIFrameElement>(null)

  function handleFrameLoad() {
    const frameDocument = frameRef.current?.contentDocument
    if (!frameDocument) return

    frameDocument.addEventListener(
      'click',
      (event: MouseEvent) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return
        }

        const clickedElement = event.target as HTMLElement | null
        const anchor = clickedElement?.closest('a[href^="#"]')
        const href = anchor?.getAttribute('href')
        const destination = href ? routeForAnchor(href) : null
        if (!destination) return

        event.preventDefault()
        window.location.assign(destination)
      },
      true,
    )
  }

  return (
    <main className="min-h-dvh">
      <iframe
        ref={frameRef}
        title="Interface Caprion"
        src="/caprion-interface.html"
        onLoad={handleFrameLoad}
        style={{
          position: 'fixed',
          inset: 0,
          display: 'block',
          width: '100%',
          height: '100dvh',
          border: 0,
          background: '#0d0e10',
        }}
      />
    </main>
  )
}
