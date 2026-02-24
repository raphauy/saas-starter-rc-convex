'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, Building2, Shield, User } from 'lucide-react'
import Link from 'next/link'
import { useAuthActions } from '@convex-dev/auth/react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { RoleBadge } from '@/components/client/users/role-badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { ThemeToggle } from '@/components/theme-toggle'
import { useMounted } from '@/hooks/use-mounted'

interface ClientBasic {
  _id: string
  name: string
  slug: string
  image?: string | null
}

interface UserAvatarProps {
  user: {
    name: string
    email: string
    image?: string
    role?: string
    clientRole?: 'admin' | 'operator'
  }
  clients: ClientBasic[]
  variant?: 'icon' | 'full'
}

export function UserAvatar({ user, clients, variant = 'icon' }: UserAvatarProps) {
  const router = useRouter()
  const mounted = useMounted()
  const { signOut } = useAuthActions()
  const isSuperadmin = user.role === 'superadmin'

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/login')
  }

  const avatar = (
    <Avatar className="h-8 w-8">
      <AvatarImage src={user.image} alt={user.name} />
      <AvatarFallback className="text-xs">{getInitials(user.name)}</AvatarFallback>
    </Avatar>
  )

  const trigger =
    variant === 'icon' ? (
      <button className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-sidebar-accent transition-colors cursor-pointer">
        {avatar}
      </button>
    ) : (
      <button className="flex w-full items-center gap-3 rounded-md p-2 hover:bg-accent transition-colors text-left cursor-pointer">
        {avatar}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{user.name}</p>
          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
        </div>
      </button>
    )

  if (!mounted) {
    return (
      <div className={variant === 'icon' ? 'flex flex-col items-center gap-2' : ''}>
        {variant === 'icon' && <div className="hidden md:block"><Skeleton className="h-9 w-9 rounded-md" /></div>}
        <Skeleton className={variant === 'icon' ? 'h-10 w-10 rounded-md' : 'h-12 w-full rounded-md'} />
      </div>
    )
  }

  return (
    <div className={variant === 'icon' ? 'flex flex-col items-center gap-2' : ''}>
      {variant === 'icon' && <div className="hidden md:block"><ThemeToggle /></div>}
      <DropdownMenu>
        {variant === 'icon' ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              {user.name}
            </TooltipContent>
          </Tooltip>
        ) : (
          <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
        )}

        <DropdownMenuContent
          className="w-64"
          align={variant === 'icon' ? 'end' : 'start'}
          side={variant === 'icon' ? 'right' : 'top'}
          sideOffset={8}
        >
          <DropdownMenuLabel className="font-normal">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col space-y-1 min-w-0">
                <p className="text-sm font-medium leading-none truncate">{user.name}</p>
                <p className="text-xs leading-none text-muted-foreground truncate">{user.email}</p>
              </div>
              {user.role === 'superadmin' ? (
                <RoleBadge role="superadmin" className="shrink-0 text-[10px] px-1.5 py-0" />
              ) : user.clientRole ? (
                <RoleBadge role={user.clientRole} className="shrink-0 text-[10px] px-1.5 py-0" />
              ) : null}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem asChild className="cursor-pointer">
            <Link href="/profile">
              <User className="mr-2 h-4 w-4" />
              <span>Perfil</span>
            </Link>
          </DropdownMenuItem>

          {isSuperadmin && (
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/admin">
                <Shield className="mr-2 h-4 w-4" />
                <span>Panel Admin</span>
              </Link>
            </DropdownMenuItem>
          )}

          {clients.length > 1 && (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="cursor-pointer">
                <Building2 className="mr-2 h-4 w-4" />
                <span>Cambiar cliente</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {clients.map((client) => (
                  <DropdownMenuItem
                    key={client._id}
                    onClick={() => router.push(`/c/${client.slug}`)}
                    className="cursor-pointer"
                  >
                    <Avatar className="mr-2 h-5 w-5">
                      <AvatarImage src={client.image ?? undefined} alt={client.name} />
                      <AvatarFallback className="text-[10px]">
                        {getInitials(client.name)}
                      </AvatarFallback>
                    </Avatar>
                    {client.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={handleSignOut}
            className="cursor-pointer text-destructive focus:text-destructive"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span>Cerrar Sesion</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
