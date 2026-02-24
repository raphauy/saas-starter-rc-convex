'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ClientSelector } from './client-selector'
import { UserAvatar } from './user-avatar'
import { primaryNavItems } from './navigation-config'
import { useMounted } from '@/hooks/use-mounted'
interface ClientBasic {
  _id: string
  name: string
  slug: string
  image?: string | null
}

interface AppSidebarProps {
  currentClient: ClientBasic
  clients: ClientBasic[]
  user: {
    name: string
    email: string
    image?: string
    role?: string
    clientRole?: 'admin' | 'operator'
  }
}

export function AppSidebar({ currentClient, clients, user }: AppSidebarProps) {
  const pathname = usePathname()
  const basePath = `/c/${currentClient.slug}`
  const mounted = useMounted()

  return (
    <aside className="hidden md:flex h-svh w-16 flex-col border-r bg-sidebar shrink-0">
        {/* Header - Logo/Client Selector */}
        <div className="flex h-14 items-center justify-center border-b">
          <ClientSelector
            currentClient={currentClient}
            clients={clients}
            variant="icon"
          />
        </div>

        {/* Navigation */}
        <nav className="flex-1 flex flex-col items-center gap-1 p-2">
          {primaryNavItems.map((item) => {
            const fullHref = `${basePath}${item.href}`
            const isActive =
              item.href === ''
                ? pathname === basePath
                : pathname.startsWith(fullHref)

            const linkElement = (
              <Link
                href={fullHref}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-md transition-colors text-primary',
                  'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  isActive &&
                    'bg-sidebar-accent text-sidebar-accent-foreground border border-primary'
                )}
              >
                <item.icon className="h-5 w-5" />
                <span className="sr-only">{item.title}</span>
              </Link>
            )

            if (!mounted) {
              return <React.Fragment key={item.href}>{linkElement}</React.Fragment>
            }

            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>
                  {linkElement}
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  {item.title}
                </TooltipContent>
              </Tooltip>
            )
          })}
        </nav>

      {/* Footer - User Avatar */}
      <div className="flex flex-col items-center gap-2 border-t p-2">
        <UserAvatar user={user} clients={clients} variant="icon" />
      </div>
    </aside>
  )
}

export { primaryNavItems }
