'use client'

import { useParams } from 'next/navigation'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { MessageCircle, Loader2 } from 'lucide-react'

export default function ConversationsPage() {
  const { slug } = useParams<{ slug: string }>()
  const conversations = useQuery(api.conversations.listByClient, { slug })

  return (
    <div className="flex flex-1 min-h-0 w-full">
      {/* Conversations List - Left Panel */}
      <div className="w-full shrink-0 border-r bg-background lg:w-[380px] flex flex-col min-h-0">
        <div className="flex h-14 items-center justify-between border-b px-4">
          <h1 className="text-lg font-semibold">Conversaciones</h1>
        </div>
        <div className="flex-1 overflow-auto">
          {conversations === undefined ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4">
              <MessageCircle className="h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">
                No hay conversaciones
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {conversations.map((conv) => (
                <a
                  key={conv._id}
                  href={`/c/${slug}/conversations/${conv._id}`}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-medium shrink-0">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate text-sm">
                      {conv.contact?.firstName || 'Conversacion'}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Empty State - Right Panel (hidden on mobile) */}
      <div className="hidden flex-1 flex-col items-center justify-center bg-muted/30 lg:flex">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <MessageCircle className="h-8 w-8 text-muted-foreground" />
          </div>
          <h2 className="mt-4 text-xl font-semibold">
            Selecciona una conversacion
          </h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Elige una conversacion de la lista para ver los mensajes y responder
          </p>
        </div>
      </div>
    </div>
  )
}
