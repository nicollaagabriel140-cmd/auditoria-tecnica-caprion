export default function Home() {
  return (
    <main className="min-h-dvh">
      <iframe
        title="Interface Caprion"
        src="/caprion-interface.html"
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
