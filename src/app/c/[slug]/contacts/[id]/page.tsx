'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Mail, Phone, Loader2 } from 'lucide-react'
import type { Id } from '@/convex/_generated/dataModel'

export default function ContactDetailPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>()

  const contact = useQuery(api.contacts.getById, {
    slug,
    contactId: id as Id<"contacts">,
  })

  if (contact === undefined) {
    return (
      <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-3xl space-y-6">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href={`/c/${slug}/contacts`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a contactos
          </Link>
        </Button>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">
                {contact.firstName} {contact.lastName || ''}
              </CardTitle>
              <Badge variant={contact.isActive ? 'default' : 'secondary'}>
                {contact.isActive ? 'Activo' : 'Inactivo'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {contact.email && (
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span>{contact.email}</span>
              </div>
            )}
            {contact.phone && (
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{contact.phone}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
