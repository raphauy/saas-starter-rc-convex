'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { UserAvatar } from './user-avatar'
import { ThemeToggle } from '@/components/theme-toggle'
import type { NavItem } from './navigation-config'
interface ClientBasic {
  _id: string
  name: string
  slug: string
  image?: string | null
}

interface MobileNavigationProps {
  currentClient: ClientBasic
  clients: ClientBasic[]
  user: {
    name: string
    email: string
    image?: string
    role?: string
    clientRole?: 'admin' | 'operator'
  }
  navItems: NavItem[]
}

export function MobileNavigation({
  currentClient,
  clients,
  user,
  navItems,
}: MobileNavigationProps) {
  const [open, setOpen] = React.useState(false)
  const pathname = usePathname()
  const basePath = `/c/${currentClient.slug}`

  return (
    <div className="md:hidden">
      {/* Mobile Header */}
      <header className="flex h-14 items-center justify-between border-b px-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex-1 mx-4">
          <span className="text-sm font-semibold truncate">{currentClient.name}</span>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <UserAvatar user={user} clients={clients} variant="icon" />
        </div>
      </header>

      {/* Mobile Sheet */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0 flex flex-col">
          <SheetHeader className="sr-only">
            <SheetTitle>Menu de navegacion</SheetTitle>
            <SheetDescription>Navegacion principal de la aplicacion</SheetDescription>
          </SheetHeader>

          {/* Header */}
          <div className="flex h-14 items-center border-b px-4 shrink-0">
            <span className="text-sm font-semibold truncate">{currentClient.name}</span>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-auto p-4">
            <ul className="space-y-1">
              {navItems.map((item) => {
                const fullHref = `${basePath}${item.href}`
                const isActive =
                  item.href === ''
                    ? pathname === basePath
                    : pathname.startsWith(fullHref)

                return (
                  <li key={item.href}>
                    <Link
                      href={fullHref}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                        'hover:bg-accent hover:text-accent-foreground',
                        isActive && 'bg-accent text-accent-foreground font-medium'
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.title}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          {/* Footer */}
          <div className="border-t p-4 shrink-0">
            <UserAvatar user={user} clients={clients} variant="full" />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
