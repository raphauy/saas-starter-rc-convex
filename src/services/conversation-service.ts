import { prisma } from '@/lib/prisma'
import type { Prisma, ConversationStatus, Conversation } from '@prisma/client'

export interface ConversationWithRelations extends Conversation {
  contact: {
    id: string
    firstName: string
    lastName: string | null
    phone: string
    profilePictureUrl: string | null
  }
  whatsappInstance: {
    id: string
    name: string
    instanceName: string
    phoneNumber: string | null
    profilePictureUrl: string | null
  }
  _count: {
    messages: number
  }
}

export interface ConversationWithMessages extends Omit<ConversationWithRelations, 'contact'> {
  contact: {
    id: string
    firstName: string
    lastName: string | null
    phone: string
    profilePictureUrl: string | null
  }
  messages: Array<{
    id: string
    conversationId: string
    evolutionMessageId: string | null
    role: string
    type: string
    metadata: Prisma.JsonValue
    createdAt: Date
    parts: Array<{
      id: string
      type: string
      content: Prisma.JsonValue
      order: number
      fileUrl: string | null
      fileName: string | null
      fileSize: number | null
      mimeType: string | null
      createdAt: Date
    }>
  }>
}

export interface PaginatedConversations {
  conversations: ConversationWithRelations[]
  total: number
  hasMore: boolean
  nextCursor?: string
}

export interface ConversationFilters {
  status?: ConversationStatus
  whatsappInstanceId?: string
  search?: string
}

export interface ConversationPagination {
  limit?: number
  cursor?: string
}

export async function getConversations(
  clientId: string,
  filters?: ConversationFilters,
  pagination?: ConversationPagination
): Promise<PaginatedConversations> {
  const limit = pagination?.limit ?? 20
  const cursor = pagination?.cursor

  const where: Prisma.ConversationWhereInput = {
    clientId,
    ...(filters?.status && { status: filters.status }),
    ...(filters?.whatsappInstanceId && { whatsappInstanceId: filters.whatsappInstanceId }),
    ...(filters?.search && {
      contact: {
        OR: [
          { firstName: { contains: filters.search, mode: 'insensitive' as const } },
          { lastName: { contains: filters.search, mode: 'insensitive' as const } },
          { phone: { contains: filters.search } },
        ],
      },
    }),
  }

  const [conversations, total] = await Promise.all([
    prisma.conversation.findMany({
      where,
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            profilePictureUrl: true,
          },
        },
        whatsappInstance: {
          select: {
            id: true,
            name: true,
            instanceName: true,
            phoneNumber: true,
            profilePictureUrl: true,
          },
        },
        _count: {
          select: { messages: true },
        },
      },
      orderBy: { lastMessageAt: { sort: 'desc', nulls: 'last' } },
      take: limit + 1,
      ...(cursor && {
        cursor: { id: cursor },
        skip: 1,
      }),
    }),
    prisma.conversation.count({ where }),
  ])

  const hasMore = conversations.length > limit
  const items = hasMore ? conversations.slice(0, -1) : conversations
  const nextCursor = hasMore ? items[items.length - 1]?.id : undefined

  return {
    conversations: items as ConversationWithRelations[],
    total,
    hasMore,
    nextCursor,
  }
}

export async function getConversationById(
  id: string,
  clientId: string
): Promise<ConversationWithRelations | null> {
  return prisma.conversation.findFirst({
    where: { id, clientId },
    include: {
      contact: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          profilePictureUrl: true,
        },
      },
      whatsappInstance: {
        select: {
          id: true,
          name: true,
          instanceName: true,
          phoneNumber: true,
          profilePictureUrl: true,
        },
      },
      _count: {
        select: { messages: true },
      },
    },
  }) as Promise<ConversationWithRelations | null>
}

export async function getOrCreateConversation(
  clientId: string,
  contactId: string,
  whatsappInstanceId: string
): Promise<Conversation> {
  const existing = await prisma.conversation.findUnique({
    where: {
      clientId_contactId_whatsappInstanceId: {
        clientId,
        contactId,
        whatsappInstanceId,
      },
    },
  })

  if (existing) {
    return existing
  }

  return prisma.conversation.create({
    data: {
      clientId,
      contactId,
      whatsappInstanceId,
      status: 'ACTIVE',
    },
  })
}

export async function getConversationWithMessages(
  id: string,
  clientId: string,
  limit: number = 50,
  cursor?: string
): Promise<ConversationWithMessages | null> {
  const conversation = await prisma.conversation.findFirst({
    where: { id, clientId },
    include: {
      contact: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          profilePictureUrl: true,
        },
      },
      whatsappInstance: {
        select: {
          id: true,
          name: true,
          instanceName: true,
          phoneNumber: true,
          profilePictureUrl: true,
        },
      },
      _count: {
        select: { messages: true },
      },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: limit,
        ...(cursor && {
          cursor: { id: cursor },
          skip: 1,
        }),
        include: {
          parts: {
            orderBy: { order: 'asc' },
          },
        },
      },
    },
  })

  if (!conversation) {
    return null
  }

  conversation.messages.reverse()

  return conversation as unknown as ConversationWithMessages
}

export async function findConversationByPhone(
  clientId: string,
  phone: string,
  whatsappInstanceId: string
): Promise<Conversation | null> {
  return prisma.conversation.findFirst({
    where: {
      clientId,
      whatsappInstanceId,
      contact: {
        phone,
      },
    },
  })
}

export async function updateConversationStatus(
  id: string,
  clientId: string,
  status: ConversationStatus
): Promise<Conversation> {
  return prisma.conversation.update({
    where: { id },
    data: { status },
  })
}

export async function archiveConversation(
  id: string,
  clientId: string
): Promise<Conversation> {
  const conversation = await prisma.conversation.findFirst({
    where: { id, clientId },
  })

  if (!conversation) {
    throw new Error('Conversación no encontrada')
  }

  return prisma.conversation.update({
    where: { id },
    data: { status: 'ARCHIVED' },
  })
}

export async function unarchiveConversation(
  id: string,
  clientId: string
): Promise<Conversation> {
  const conversation = await prisma.conversation.findFirst({
    where: { id, clientId },
  })

  if (!conversation) {
    throw new Error('Conversación no encontrada')
  }

  return prisma.conversation.update({
    where: { id },
    data: { status: 'ACTIVE' },
  })
}

export async function updateConversationTimestamps(
  conversationId: string,
  isInbound: boolean
): Promise<void> {
  const now = new Date()

  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      lastMessageAt: now,
      ...(isInbound
        ? { lastInboundAt: now }
        : { lastOutboundAt: now }),
    },
  })
}

export async function getConversationCounts(
  clientId: string
): Promise<{ all: number; active: number; archived: number }> {
  const [all, active, archived] = await Promise.all([
    prisma.conversation.count({ where: { clientId } }),
    prisma.conversation.count({ where: { clientId, status: 'ACTIVE' } }),
    prisma.conversation.count({ where: { clientId, status: 'ARCHIVED' } }),
  ])

  return { all, active, archived }
}

export async function getLatestConversationForContact(
  contactId: string,
  clientId: string
): Promise<{ id: string; whatsappInstanceName: string | null } | null> {
  const conversation = await prisma.conversation.findFirst({
    where: { contactId, clientId },
    orderBy: { lastMessageAt: 'desc' },
    select: {
      id: true,
      whatsappInstance: {
        select: { name: true },
      },
    },
  })

  if (!conversation) {
    return null
  }

  return {
    id: conversation.id,
    whatsappInstanceName: conversation.whatsappInstance?.name ?? null,
  }
}
