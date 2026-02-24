'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Plus, Users, Loader2, Search } from 'lucide-react'

export default function ContactsPage() {
  const { slug } = useParams<{ slug: string }>()
  const [searchTerm, setSearchTerm] = useState('')

  const contacts = useQuery(
    searchTerm
      ? api.contacts.search
      : api.contacts.listByClient,
    searchTerm
      ? { slug, searchTerm }
      : { slug }
  )

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-5xl">
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Contactos</h1>
              {contacts !== undefined && (
                <p className="text-sm text-muted-foreground">
                  {contacts.length} contacto{contacts.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>
            <Button asChild>
              <Link href={`/c/${slug}/contacts?new=true`}>
                <Plus className="mr-2 h-4 w-4" />
                Nuevo contacto
              </Link>
            </Button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar contactos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          {contacts === undefined ? (
            <div className="space-y-4">
              <div className="rounded-md border">
                <div className="divide-y">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 px-4 py-3">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <div className="flex-1 space-y-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-48" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <h2 className="mt-4 text-xl font-semibold">No hay contactos</h2>
              <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                Comienza agregando tu primer contacto
              </p>
            </div>
          ) : (
            <div className="rounded-md border">
              <div className="divide-y">
                {contacts.map((contact) => (
                  <Link
                    key={contact._id}
                    href={`/c/${slug}/contacts/${contact._id}`}
                    className="flex items-center gap-4 px-4 py-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-medium">
                      {contact.firstName[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {contact.firstName} {contact.lastName || ''}
                      </p>
                      {contact.email && (
                        <p className="text-sm text-muted-foreground truncate">
                          {contact.email}
                        </p>
                      )}
                    </div>
                    {contact.phone && (
                      <span className="text-sm text-muted-foreground hidden sm:block">
                        {contact.phone}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
