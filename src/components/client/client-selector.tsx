'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Check, ChevronsUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { useMounted } from '@/hooks/use-mounted'
interface ClientBasic {
  _id: string
  name: string
  slug: string
  image?: string | null
}

const RECENT_CLIENTS_KEY = 'saas_recent_clients'
const MAX_RECENT_CLIENTS = 3

interface ClientSelectorProps {
  currentClient: ClientBasic
  clients: ClientBasic[]
  variant?: 'icon' | 'full'
}

function getRecentClients(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const stored = localStorage.getItem(RECENT_CLIENTS_KEY)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

function saveRecentClient(slug: string): void {
  if (typeof window === 'undefined') return
  try {
    const recent = getRecentClients().filter((s) => s !== slug)
    recent.unshift(slug)
    localStorage.setItem(
      RECENT_CLIENTS_KEY,
      JSON.stringify(recent.slice(0, MAX_RECENT_CLIENTS))
    )
  } catch {
    // Ignore localStorage errors
  }
}

export function ClientSelector({
  currentClient,
  clients,
  variant = 'full',
}: ClientSelectorProps) {
  const [open, setOpen] = React.useState(false)
  const [recentSlugs, setRecentSlugs] = React.useState<string[]>([])
  const router = useRouter()
  const mounted = useMounted()

  React.useEffect(() => {
    setRecentSlugs(getRecentClients())
  }, [])

  const handleSelectClient = (client: ClientBasic) => {
    if (client.slug === currentClient.slug) {
      setOpen(false)
      return
    }

    saveRecentClient(client.slug)

    const newPath = `/c/${client.slug}`

    setOpen(false)
    router.push(newPath)
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const recentClients = clients.filter((c) =>
    recentSlugs.includes(c.slug) && c.slug !== currentClient.slug
  )
  const otherClients = clients.filter(
    (c) => !recentSlugs.includes(c.slug) && c.slug !== currentClient.slug
  )

  if (!mounted) {
    return variant === 'icon' ? (
      <Skeleton className="h-10 w-10 rounded-md" />
    ) : (
      <Skeleton className="h-10 w-full rounded-md" />
    )
  }

  const iconTrigger = (
    <Button
      variant="ghost"
      size="icon"
      role="combobox"
      aria-expanded={open}
      className="h-10 w-10"
    >
      <Avatar className="h-8 w-8">
        <AvatarImage src={currentClient.image ?? undefined} alt={currentClient.name} />
        <AvatarFallback className="text-xs">
          {getInitials(currentClient.name)}
        </AvatarFallback>
      </Avatar>
    </Button>
  )

  const fullTrigger = (
    <Button
      variant="ghost"
      role="combobox"
      aria-expanded={open}
      className="w-full justify-between h-10 px-2"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Avatar className="h-6 w-6 shrink-0">
          <AvatarImage src={currentClient.image ?? undefined} alt={currentClient.name} />
          <AvatarFallback className="text-xs">
            {getInitials(currentClient.name)}
          </AvatarFallback>
        </Avatar>
        <span className="truncate text-sm font-medium">{currentClient.name}</span>
      </div>
      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
    </Button>
  )

  if (clients.length <= 1) {
    return variant === 'icon' ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex h-10 w-10 items-center justify-center">
            <Avatar className="h-8 w-8">
              <AvatarImage src={currentClient.image ?? undefined} alt={currentClient.name} />
              <AvatarFallback className="text-xs">
                {getInitials(currentClient.name)}
              </AvatarFallback>
            </Avatar>
          </div>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {currentClient.name}
        </TooltipContent>
      </Tooltip>
    ) : (
      <div className="flex items-center gap-2 px-2 h-10">
        <Avatar className="h-6 w-6 shrink-0">
          <AvatarImage src={currentClient.image ?? undefined} alt={currentClient.name} />
          <AvatarFallback className="text-xs">
            {getInitials(currentClient.name)}
          </AvatarFallback>
        </Avatar>
        <span className="truncate text-sm font-medium">{currentClient.name}</span>
      </div>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {variant === 'icon' ? iconTrigger : fullTrigger}
      </PopoverTrigger>
      <PopoverContent className="w-[260px] p-0" align="start" side="right" sideOffset={8}>
        <Command>
          <CommandInput placeholder="Buscar cliente..." />
          <CommandList>
            <CommandEmpty>No se encontraron clientes.</CommandEmpty>

            <CommandGroup heading="Actual">
              <CommandItem
                value={currentClient.slug}
                onSelect={() => setOpen(false)}
              >
                <Avatar className="h-6 w-6 mr-2">
                  <AvatarImage src={currentClient.image ?? undefined} alt={currentClient.name} />
                  <AvatarFallback className="text-xs">
                    {getInitials(currentClient.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate">{currentClient.name}</span>
                <Check className="ml-auto h-4 w-4" />
              </CommandItem>
            </CommandGroup>

            {recentClients.length > 0 && (
              <CommandGroup heading="Recientes">
                {recentClients.map((client) => (
                  <CommandItem
                    key={client._id}
                    value={client.slug}
                    onSelect={() => handleSelectClient(client)}
                  >
                    <Avatar className="h-6 w-6 mr-2">
                      <AvatarImage src={client.image ?? undefined} alt={client.name} />
                      <AvatarFallback className="text-xs">
                        {getInitials(client.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate">{client.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {otherClients.length > 0 && (
              <CommandGroup heading="Todos">
                {otherClients.map((client) => (
                  <CommandItem
                    key={client._id}
                    value={client.slug}
                    onSelect={() => handleSelectClient(client)}
                  >
                    <Avatar className="h-6 w-6 mr-2">
                      <AvatarImage src={client.image ?? undefined} alt={client.name} />
                      <AvatarFallback className="text-xs">
                        {getInitials(client.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate">{client.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
