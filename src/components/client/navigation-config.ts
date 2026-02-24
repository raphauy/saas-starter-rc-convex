import {
  Home,
  Users,
  MessageSquare,
  Settings,
  UserCog,
  Smartphone,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  title: string
  href: string
  icon: LucideIcon
  exact?: boolean
}

export const primaryNavItems: NavItem[] = [
  {
    title: 'Inicio',
    href: '',
    icon: Home,
  },
  {
    title: 'Contactos',
    href: '/contacts',
    icon: Users,
  },
  {
    title: 'Conversaciones',
    href: '/conversations',
    icon: MessageSquare,
  },
  {
    title: 'Usuarios',
    href: '/users',
    icon: UserCog,
  },
  {
    title: 'WhatsApp',
    href: '/whatsapp',
    icon: Smartphone,
  },
  {
    title: 'Configuración',
    href: '/settings',
    icon: Settings,
  },
]
