import { notFound } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getUserClients, getAllActiveClients, getUserClientRole } from '@/services/user-service'
import { getClientBySlug } from '@/services/client-service'
import { AppSidebar, primaryNavItems } from '@/components/client/app-sidebar'
import { MobileNavigation } from '@/components/client/mobile-navigation'
import { TooltipProvider } from '@/components/ui/tooltip'

interface ClientLayoutProps {
  children: React.ReactNode
  params: Promise<{ slug: string }>
}

export default async function ClientLayout({ children, params }: ClientLayoutProps) {
  const { slug } = await params
  const session = await auth()

  if (!session?.user?.id) {
    notFound()
  }

  const isSuperadmin = session.user.role === 'superadmin'

  const [currentClient, userClients, clientRole] = await Promise.all([
    getClientBySlug(slug),
    isSuperadmin ? getAllActiveClients() : getUserClients(session.user.id),
    getUserClientRole(session.user.id, slug),
  ])

  if (!currentClient) {
    notFound()
  }

  const hasAccess = userClients.some((c) => c.slug === slug)
  if (!hasAccess && !isSuperadmin) {
    notFound()
  }

  const clientsForSidebar = userClients

  const user = {
    name: session.user.name ?? 'Usuario',
    email: session.user.email ?? '',
    image: session.user.image ?? undefined,
    role: session.user.role ?? undefined,
    clientRole: clientRole as 'admin' | 'operator' | undefined,
  }

  return (
    <TooltipProvider delayDuration={0}>
      <div className="flex h-svh w-full flex-col md:flex-row bg-background md:bg-muted/50 overflow-hidden">
        {/* Mobile Navigation - only visible on mobile */}
        <MobileNavigation
          currentClient={currentClient}
          clients={clientsForSidebar}
          user={user}
          navItems={primaryNavItems}
        />
        {/* Desktop Sidebar - only visible on desktop */}
        <AppSidebar
          currentClient={currentClient}
          clients={clientsForSidebar}
          user={user}
        />
        <div className="flex flex-1 flex-col overflow-hidden min-h-0 min-w-0">
          {children}
        </div>
      </div>
    </TooltipProvider>
  )
}
