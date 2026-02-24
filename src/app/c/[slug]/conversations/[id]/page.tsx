'use client'

import { useParams } from 'next/navigation'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { MessageCircle, ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import type { Id } from '@/convex/_generated/dataModel'

export default function ConversationDetailPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>()

  const conversation = useQuery(api.conversations.getById, {
    slug,
    conversationId: id as Id<"conversations">,
  })

  const conversations = useQuery(api.conversations.listByClient, { slug })

  // Messages update in real-time!
  const messagesData = useQuery(api.messages.listByConversation, {
    slug,
    conversationId: id as Id<"conversations">,
  })

  if (conversation === undefined || conversations === undefined) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex flex-1 min-h-0 w-full">
      {/* Conversations List - Left Panel (hidden on mobile) */}
      <div className="hidden w-[380px] shrink-0 border-r bg-background lg:flex lg:flex-col lg:min-h-0">
        <div className="flex h-14 items-center justify-between border-b px-4">
          <h2 className="text-lg font-semibold">Conversaciones</h2>
        </div>
        <div className="flex-1 overflow-auto">
          <div className="divide-y">
            {(conversations ?? []).map((conv) => (
              <a
                key={conv._id}
                href={`/c/${slug}/conversations/${conv._id}`}
                className={`flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors ${
                  conv._id === id ? 'bg-muted' : ''
                }`}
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
        </div>
      </div>

      {/* Conversation View - Right Panel */}
      <div className="flex flex-1 flex-col min-h-0 min-w-0">
        {/* Header */}
        <div className="flex h-14 items-center gap-3 border-b px-4">
          <Button variant="ghost" size="icon" asChild className="lg:hidden">
            <Link href={`/c/${slug}/conversations`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h2 className="font-semibold truncate">
            {conversation.contact?.firstName} {conversation.contact?.lastName || ''}
          </h2>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-auto p-4">
          <div className="mx-auto max-w-2xl space-y-4">
            {messagesData === undefined ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : messagesData.messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <MessageCircle className="h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No hay mensajes en esta conversacion
                </p>
              </div>
            ) : (
              messagesData.messages.map((message) => (
                <div
                  key={message._id}
                  className={`flex ${
                    message.role === 'assistant' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg px-4 py-2 ${
                      message.role === 'assistant'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    {message.parts.map((part) => (
                      <p key={part._id} className="text-sm">
                        {(part.content as Record<string, unknown>)?.text as string || ''}
                      </p>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Input */}
        <div className="border-t p-4">
          <div className="mx-auto max-w-2xl">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Escribe un mensaje..."
                className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
                disabled
              />
              <Button disabled>Enviar</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
