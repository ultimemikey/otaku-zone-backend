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
export class StatusesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly friendshipsService: FriendshipsService,
  ) {}

  async create(
    authorId: string,
    data: {
      type: 'PHOTO' | 'TEXT' | 'MOOD' | 'QUOTE';
      content?: string;
      mediaUrl?: string;
      mediaType?: string;
      privacyLevel?: 'PUBLIC' | 'FRIENDS' | 'PRIVATE';
    },
  ) {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    return this.prisma.status.create({
      data: {
        authorId,
        type: data.type,
        content: data.content,
        mediaUrl: data.mediaUrl,
        mediaType: data.mediaType,
        expiresAt,
        privacyLevel: data.privacyLevel ?? 'FRIENDS',
      },
    });
  }

  async getForUser(viewerId: string) {
    const friends = await this.prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ requesterId: viewerId }, { addresseeId: viewerId }],
      },
      select: {
        requesterId: true,
        addresseeId: true,
      },
    });

    const friendIds = friends.map((f) =>
      f.requesterId === viewerId ? f.addresseeId : f.requesterId,
    );

    const now = new Date();

    return this.prisma.status.findMany({
      where: {
        authorId: { in: [...friendIds, viewerId] },
        expiresAt: { gt: now },
        deletedAt: null,
        OR: [
          { privacyLevel: 'PUBLIC' },
          { privacyLevel: 'FRIENDS', authorId: { in: friendIds } },
          { authorId: viewerId },
        ],
      },
      include: {
        author: {
          select: {
            id: true,
            pseudo: true,
            avatar: true,
            otakuLevel: true,
          },
        },
        views: {
          where: { viewerId },
          select: { id: true },
        },
        reactions: {
          select: {
            id: true,
            emoji: true,
            userId: true,
          },
        },
        _count: {
          select: { views: true, reactions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async viewStatus(userId: string, statusId: string) {
    const status = await this.prisma.status.findUnique({
      where: { id: statusId },
    });
    if (!status || status.deletedAt) {
      throw new NotFoundException('Statut introuvable');
    }
    if (status.expiresAt < new Date()) {
      throw new BadRequestException('Statut expiré');
    }

    const isFriend = await this.friendshipsService.areFriends(userId, status.authorId);
    if (
      status.privacyLevel === 'FRIENDS' &&
      !isFriend &&
      status.authorId !== userId
    ) {
      throw new ForbiddenException('Accès non autorisé');
    }

    return this.prisma.statusView.create({
      data: { statusId, viewerId: userId },
    });
  }

  async deleteStatus(userId: string, statusId: string) {
    const status = await this.prisma.status.findUnique({
      where: { id: statusId },
    });
    if (!status) {
      throw new NotFoundException('Statut introuvable');
    }
    if (status.authorId !== userId) {
      throw new ForbiddenException('Vous ne pouvez supprimer que vos propres statuts');
    }

    return this.prisma.status.update({
      where: { id: statusId },
      data: { deletedAt: new Date() },
    });
  }

  async reactToStatus(
    userId: string,
    statusId: string,
    emoji: string,
  ) {
    const status = await this.prisma.status.findUnique({
      where: { id: statusId },
    });
    if (!status || status.deletedAt) {
      throw new NotFoundException('Statut introuvable');
    }

    const existing = await this.prisma.statusReaction.findUnique({
      where: { statusId_userId: { statusId, userId } },
    });

    if (existing) {
      return this.prisma.statusReaction.update({
        where: { id: existing.id },
        data: { emoji },
      });
    }

    return this.prisma.statusReaction.create({
      data: { statusId, userId, emoji },
    });
  }

  async getViewers(statusId: string, userId: string) {
    const status = await this.prisma.status.findUnique({
      where: { id: statusId },
    });
    if (!status) {
      throw new NotFoundException('Statut introuvable');
    }
    if (status.authorId !== userId) {
      throw new ForbiddenException('Seul l\'auteur peut voir les consultations');
    }

    return this.prisma.statusView.findMany({
      where: { statusId },
      include: {
        viewer: {
          select: { id: true, pseudo: true, avatar: true },
        },
      },
      orderBy: { viewedAt: 'desc' },
    });
  }

  async cleanupExpired() {
    return this.prisma.status.updateMany({
      where: {
        expiresAt: { lt: new Date() },
        deletedAt: null,
      },
      data: { deletedAt: new Date() },
    });
  }
}
