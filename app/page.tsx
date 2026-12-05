import { Closing } from '@/components/caprion/home/closing'
import { Features } from '@/components/caprion/home/features'
import { Hero } from '@/components/caprion/home/hero'
import { SiteHeader } from '@/components/caprion/home/site-header'
import { auth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const { data: session } = await auth.getSession()

  return (
    <main className="marketing-shell home-page">
      <SiteHeader active="inicio" isAuthenticated={Boolean(session?.user)} />
      <Hero />
      <Features />
      <Closing />
    </main>
  )
}
