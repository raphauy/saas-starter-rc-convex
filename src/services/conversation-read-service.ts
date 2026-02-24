import { prisma } from '@/lib/prisma'

export interface UnreadCountByConversation {
  conversationId: string
  unreadCount: number
}

export async function getUnreadCount(
  conversationId: string,
  userId: string
): Promise<number> {
  const status = await prisma.conversationReadStatus.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId,
      },
    },
    select: {
      unreadCount: true,
    },
  })

  return status?.unreadCount ?? 0
}

export async function getUnreadCountsForUser(
  clientId: string,
  userId: string
): Promise<UnreadCountByConversation[]> {
  const statuses = await prisma.conversationReadStatus.findMany({
    where: {
      userId,
      conversation: {
        clientId,
      },
      unreadCount: {
        gt: 0,
      },
    },
    select: {
      conversationId: true,
      unreadCount: true,
    },
  })

  return statuses
}

export async function getTotalUnreadCount(
  clientId: string,
  userId: string
): Promise<number> {
  const result = await prisma.conversationReadStatus.aggregate({
    where: {
      userId,
      conversation: {
        clientId,
      },
      unreadCount: {
        gt: 0,
      },
    },
    _sum: {
      unreadCount: true,
    },
  })

  return result._sum.unreadCount ?? 0
}

export async function incrementUnreadCount(
  conversationId: string,
  userIds: string[]
): Promise<void> {
  if (userIds.length === 0) return

  await Promise.all(
    userIds.map((userId) =>
      prisma.conversationReadStatus.upsert({
        where: {
          conversationId_userId: {
            conversationId,
            userId,
          },
        },
        create: {
          conversationId,
          userId,
          unreadCount: 1,
        },
        update: {
          unreadCount: {
            increment: 1,
          },
        },
      })
    )
  )
}

export async function markAsRead(
  conversationId: string,
  userId: string
): Promise<void> {
  await prisma.conversationReadStatus.deleteMany({
    where: {
      conversationId,
      userId,
    },
  })
}

export async function markAllAsRead(
  clientId: string,
  userId: string
): Promise<number> {
  const result = await prisma.conversationReadStatus.deleteMany({
    where: {
      userId,
      conversation: {
        clientId,
      },
    },
  })

  return result.count
}

export async function getUsersToNotify(
  clientId: string,
  excludeUserId?: string
): Promise<string[]> {
  const clientUsers = await prisma.clientUser.findMany({
    where: {
      clientId,
      user: {
        isActive: true,
      },
    },
    select: {
      userId: true,
    },
  })

  return clientUsers
    .map((cu) => cu.userId)
    .filter((id) => id !== excludeUserId)
}

export async function notifyAllClientUsers(
  conversationId: string,
  clientId: string,
  excludeUserId?: string
): Promise<void> {
  const userIds = await getUsersToNotify(clientId, excludeUserId)
  await incrementUnreadCount(conversationId, userIds)
}
