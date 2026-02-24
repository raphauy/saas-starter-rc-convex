import { notFound } from 'next/navigation'
import Link from 'next/link'
import { requireClientMember } from '@/lib/client-auth'
import { getContactById } from '@/services/contact-service'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Mail, Phone } from 'lucide-react'

interface ContactDetailPageProps {
  params: Promise<{ slug: string; id: string }>
}

export default async function ContactDetailPage({ params }: ContactDetailPageProps) {
  const { slug, id } = await params

  const { client } = await requireClientMember(slug)

  const contact = await getContactById(id, client.id)

  if (!contact) {
    notFound()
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
