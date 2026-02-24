'use client'

import { useParams } from 'next/navigation'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { AppSidebar, primaryNavItems } from '@/components/client/app-sidebar'
import { MobileNavigation } from '@/components/client/mobile-navigation'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Loader2 } from 'lucide-react'

interface ClientLayoutProps {
  children: React.ReactNode
}

export default function ClientLayout({ children }: ClientLayoutProps) {
  const { slug } = useParams<{ slug: string }>()

  const currentClient = useQuery(api.clients.getBySlug, { slug })
  const userClients = useQuery(api.clientUsers.getUserClients)
  const myRole = useQuery(api.clientUsers.getMyRoleInClient, { slug })

  if (currentClient === undefined || userClients === undefined || myRole === undefined) {
    return (
      <div className="flex h-svh w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!currentClient) {
    return (
      <div className="flex h-svh w-full items-center justify-center">
        <p className="text-muted-foreground">Cliente no encontrado</p>
      </div>
    )
  }

  // Map Convex client data to ClientBasic shape
  const currentClientBasic = {
    _id: currentClient._id,
    name: currentClient.name,
    slug: currentClient.slug,
    image: currentClient.image ?? null,
  }

  const clientsForSidebar = (userClients ?? []).map((c) => ({
    _id: c._id,
    name: c.name,
    slug: c.slug,
    image: c.image ?? null,
  }))

  const user = {
    name: myRole.userName ?? 'Usuario',
    email: myRole.userEmail ?? '',
    image: myRole.userImage ?? undefined,
    role: myRole.userRole ?? undefined,
    clientRole: myRole.role as 'admin' | 'operator' | undefined,
  }

  return (
    <TooltipProvider delayDuration={0}>
      <div className="flex h-svh w-full flex-col md:flex-row bg-background md:bg-muted/50 overflow-hidden">
        {/* Mobile Navigation - only visible on mobile */}
        <MobileNavigation
          currentClient={currentClientBasic}
          clients={clientsForSidebar}
          user={user}
          navItems={primaryNavItems}
        />
        {/* Desktop Sidebar - only visible on desktop */}
        <AppSidebar
          currentClient={currentClientBasic}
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
