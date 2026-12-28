import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FriendshipsService } from '../friendships/friendships.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly friendshipsService: FriendshipsService,
  ) {}

  async getConversations(userId: string) {
    return this.prisma.conversation.findMany({
      where: {
        participants: { some: { userId } },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                pseudo: true,
                avatar: true,
                lastSeenAt: true,
                isActive: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: { id: true, pseudo: true },
            },
          },
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  async getConversationMessages(
    userId: string,
    conversationId: string,
    cursor?: string,
    take = 50,
  ) {
    const participant = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, userId },
    });
    if (!participant) {
      throw new ForbiddenException('Accès à cette conversation interdit');
    }

    return this.prisma.message.findMany({
      where: { conversationId, deletedAt: null },
      take,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      include: {
        sender: {
          select: { id: true, pseudo: true, avatar: true },
        },
        reactions: {
          select: { id: true, emoji: true, userId: true },
        },
      },
    });
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    data: {
      type: 'TEXT' | 'PHOTO' | 'VOICE';
      content?: string;
      mediaUrl?: string;
      mediaType?: string;
      mediaDuration?: number;
    },
  ) {
    const participant = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, userId: senderId },
    });
    if (!participant) {
      throw new ForbiddenException('Accès à cette conversation interdit');
    }

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderId,
        type: data.type,
        content: data.content,
        mediaUrl: data.mediaUrl,
        mediaType: data.mediaType,
        mediaDuration: data.mediaDuration,
        expiresAt,
      },
      include: {
        sender: {
          select: { id: true, pseudo: true, avatar: true },
        },
      },
    });

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    });

    return message;
  }

  async markAsRead(
    conversationId: string,
    userId: string,
    messageId?: string,
  ) {
    await this.prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: new Date() },
    });

    if (messageId) {
      await this.prisma.message.updateMany({
        where: {
          conversationId,
          senderId: { not: userId },
          isRead: false,
          ...(messageId && { id: messageId }),
        },
        data: { isRead: true, readAt: new Date() },
      });
    } else {
      await this.prisma.message.updateMany({
        where: {
          conversationId,
          senderId: { not: userId },
          isRead: false,
        },
        data: { isRead: true, readAt: new Date() },
      });
    }
  }

  async deleteMessage(userId: string, messageId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });
    if (!message) {
      throw new NotFoundException('Message introuvable');
    }
    if (message.senderId !== userId) {
      throw new ForbiddenException('Vous ne pouvez supprimer que vos propres messages');
    }

    return this.prisma.message.update({
      where: { id: messageId },
      data: { deletedAt: new Date() },
    });
  }

  async getUnreadCount(userId: string) {
    const conversations = await this.prisma.conversation.findMany({
      where: {
        participants: { some: { userId } },
      },
      include: {
        messages: {
          where: {
            senderId: { not: userId },
            isRead: false,
            deletedAt: null,
          },
        },
      },
    });

    return conversations.reduce(
      (acc, conv) => acc + conv.messages.length,
      0,
    );
  }

  async createPrivateConversation(user1Id: string, user2Id: string) {
    const areFriends = await this.friendshipsService.areFriends(
      user1Id,
      user2Id,
    );
    if (!areFriends) {
      throw new ForbiddenException('Vous devez être amis pour démarrer une conversation');
    }

    const existing = await this.prisma.conversation.findFirst({
      where: {
        type: 'PRIVATE',
        participants: {
          every: { userId: { in: [user1Id, user2Id] } },
        },
      },
      include: { participants: true },
    });
    if (existing) {
      return existing;
    }

    return this.prisma.conversation.create({
      data: {
        type: 'PRIVATE',
        participants: {
          create: [
            { userId: user1Id },
            { userId: user2Id },
          ],
        },
      },
      include: {
        participants: {
          include: { user: { select: { id: true, pseudo: true, avatar: true } } },
        },
      },
    });
  }
}
