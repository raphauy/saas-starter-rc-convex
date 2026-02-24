import { prisma } from '@/lib/prisma'
import type { Prisma, Message, MessagePartType } from '@prisma/client'
import { updateConversationTimestamps } from './conversation-service'

function toJsonValue(value: Record<string, unknown>): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue
}

export interface UIMessage {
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
    createdAt?: Date
  }>
}

export interface MessageWithParts extends Message {
  parts: Array<{
    id: string
    type: MessagePartType
    content: Prisma.JsonValue
    order: number
    fileUrl: string | null
    fileName: string | null
    fileSize: number | null
    mimeType: string | null
    createdAt: Date
  }>
}

export interface PaginatedMessages {
  messages: MessageWithParts[]
  hasMore: boolean
  nextCursor?: string
}

export interface CreateInboundMessageData {
  conversationId: string
  evolutionMessageId: string
  parts: Array<{
    type: MessagePartType
    content: Record<string, unknown>
    order?: number
    fileUrl?: string
    fileName?: string
    fileSize?: number
    mimeType?: string
  }>
  metadata?: Record<string, unknown>
  createdAt?: Date
}

export interface CreateManualMessageData {
  conversationId: string
  userId: string
  userName: string
  userImage?: string
  evolutionMessageId?: string
  parts: Array<{
    type: MessagePartType
    content: Record<string, unknown>
    order?: number
    fileUrl?: string
    fileName?: string
    fileSize?: number
    mimeType?: string
  }>
}

export async function getMessages(
  conversationId: string,
  limit: number = 50,
  cursor?: string
): Promise<PaginatedMessages> {
  const messages = await prisma.message.findMany({
    where: { conversationId },
    include: {
      parts: {
        orderBy: { order: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
    ...(cursor && {
      cursor: { id: cursor },
      skip: 1,
    }),
  })

  const hasMore = messages.length > limit
  const items = hasMore ? messages.slice(0, -1) : messages
  const nextCursor = hasMore ? items[items.length - 1]?.id : undefined

  items.reverse()

  return {
    messages: items as MessageWithParts[],
    hasMore,
    nextCursor,
  }
}

export async function getMessageById(id: string): Promise<MessageWithParts | null> {
  return prisma.message.findUnique({
    where: { id },
    include: {
      parts: {
        orderBy: { order: 'asc' },
      },
    },
  }) as Promise<MessageWithParts | null>
}

export async function getMessageByIdForClient(
  messageId: string,
  clientId: string
): Promise<MessageWithParts | null> {
  return prisma.message.findFirst({
    where: {
      id: messageId,
      conversation: { clientId },
    },
    include: {
      parts: {
        orderBy: { order: 'asc' },
      },
    },
  }) as Promise<MessageWithParts | null>
}

export async function findByEvolutionMessageId(
  evolutionMessageId: string
): Promise<Message | null> {
  return prisma.message.findUnique({
    where: { evolutionMessageId },
  })
}

export async function createInboundMessage(
  data: CreateInboundMessageData
): Promise<MessageWithParts> {
  const existing = await findByEvolutionMessageId(data.evolutionMessageId)
  if (existing) {
    return prisma.message.findUnique({
      where: { id: existing.id },
      include: { parts: { orderBy: { order: 'asc' } } },
    }) as Promise<MessageWithParts>
  }

  const message = await prisma.message.create({
    data: {
      conversationId: data.conversationId,
      role: 'user',
      type: 'INBOUND',
      evolutionMessageId: data.evolutionMessageId,
      metadata: toJsonValue(data.metadata ?? {}),
      createdAt: data.createdAt ?? new Date(),
      parts: {
        create: data.parts.map((part, index) => ({
          type: part.type,
          content: toJsonValue(part.content),
          order: part.order ?? index,
          fileUrl: part.fileUrl,
          fileName: part.fileName,
          fileSize: part.fileSize,
          mimeType: part.mimeType,
        })),
      },
    },
    include: {
      parts: {
        orderBy: { order: 'asc' },
      },
    },
  })

  await updateConversationTimestamps(data.conversationId, true)

  return message as MessageWithParts
}

export async function createManualMessage(
  data: CreateManualMessageData
): Promise<MessageWithParts> {
  const message = await prisma.message.create({
    data: {
      conversationId: data.conversationId,
      role: 'assistant',
      type: 'MANUAL',
      evolutionMessageId: data.evolutionMessageId,
      metadata: toJsonValue({
        userId: data.userId,
        userName: data.userName,
        userImage: data.userImage,
      }),
      parts: {
        create: data.parts.map((part, index) => ({
          type: part.type,
          content: toJsonValue(part.content),
          order: part.order ?? index,
          fileUrl: part.fileUrl,
          fileName: part.fileName,
          fileSize: part.fileSize,
          mimeType: part.mimeType,
        })),
      },
    },
    include: {
      parts: {
        orderBy: { order: 'asc' },
      },
    },
  })

  await updateConversationTimestamps(data.conversationId, false)

  return message as MessageWithParts
}

export async function createExternalMessage(
  conversationId: string,
  evolutionMessageId: string,
  parts: Array<{
    type: MessagePartType
    content: Record<string, unknown>
    order?: number
    fileUrl?: string
    fileName?: string
    fileSize?: number
    mimeType?: string
  }>,
  createdAt?: Date
): Promise<MessageWithParts> {
  const existing = await findByEvolutionMessageId(evolutionMessageId)
  if (existing) {
    return prisma.message.findUnique({
      where: { id: existing.id },
      include: { parts: { orderBy: { order: 'asc' } } },
    }) as Promise<MessageWithParts>
  }

  const message = await prisma.message.create({
    data: {
      conversationId,
      role: 'assistant',
      type: 'EXTERNAL',
      evolutionMessageId,
      metadata: toJsonValue({}),
      createdAt: createdAt ?? new Date(),
      parts: {
        create: parts.map((part, index) => ({
          type: part.type,
          content: toJsonValue(part.content),
          order: part.order ?? index,
          fileUrl: part.fileUrl,
          fileName: part.fileName,
          fileSize: part.fileSize,
          mimeType: part.mimeType,
        })),
      },
    },
    include: {
      parts: {
        orderBy: { order: 'asc' },
      },
    },
  })

  await updateConversationTimestamps(conversationId, false)

  return message as MessageWithParts
}

export async function getMessageCount(conversationId: string): Promise<number> {
  return prisma.message.count({
    where: { conversationId },
  })
}

export async function getLatestMessage(
  conversationId: string
): Promise<MessageWithParts | null> {
  return prisma.message.findFirst({
    where: { conversationId },
    orderBy: { createdAt: 'desc' },
    include: {
      parts: {
        orderBy: { order: 'asc' },
      },
    },
  }) as Promise<MessageWithParts | null>
}
