'use client'

import { usePathname } from 'next/navigation'

export function Backdrop() {
  const pathname = usePathname()

  if (pathname === '/') return null

  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-background">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/faraglioni.jpg"
        alt=""
        className="size-full scale-[1.03] object-cover object-[72%_50%] md:object-center"
      />
      <div className="absolute inset-0 bg-[linear-gradient(100deg,rgb(6_20_33/0.72)_0%,rgb(6_20_33/0.28)_55%,rgb(6_20_33/0.05)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(6_20_33/0.35)_0%,transparent_30%,rgb(6_20_33/0.55)_100%)]" />
      <div
        className="absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  )
}
