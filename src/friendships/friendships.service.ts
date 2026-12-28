import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class FriendshipsService {
  constructor(private readonly prisma: PrismaService) {}

  async sendRequest(requesterId: string, addresseePseudo: string) {
    if (requesterId === addresseePseudo) {
      throw new BadRequestException('Vous ne pouvez pas vous ajouter vous-même');
    }

    const addressee = await this.prisma.user.findUnique({
      where: { pseudo: addresseePseudo },
    });
    if (!addressee) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    const block = await this.prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: requesterId, blockedId: addressee.id },
          { blockerId: addressee.id, blockedId: requesterId },
        ],
      },
    });
    if (block) {
      throw new ForbiddenException('Impossible d\'envoyer une invitation');
    }

    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId, addresseeId: addressee.id },
          { requesterId: addressee.id, addresseeId: requesterId },
        ],
      },
    });
    if (existing) {
      if (existing.status === 'ACCEPTED') {
        throw new BadRequestException('Vous êtes déjà amis');
      }
      if (existing.status === 'PENDING') {
        throw new BadRequestException('Une invitation est déjà en attente');
      }
      await this.prisma.friendship.delete({ where: { id: existing.id } });
    }

    const pendingCount = await this.prisma.friendship.count({
      where: { requesterId, status: 'PENDING' },
    });
    if (pendingCount >= 10) {
      throw new BadRequestException('Limite d\'invitations en attente atteinte');
    }

    return this.prisma.friendship.create({
      data: {
        requesterId,
        addresseeId: addressee.id,
        status: 'PENDING',
      },
      include: {
        addressee: {
          select: { id: true, pseudo: true, avatar: true },
        },
      },
    });
  }

  async respondToRequest(
    userId: string,
    friendshipId: string,
    accept: boolean,
  ) {
    const friendship = await this.prisma.friendship.findUnique({
      where: { id: friendshipId },
    });
    if (!friendship) {
      throw new NotFoundException('Invitation introuvable');
    }
    if (friendship.addresseeId !== userId) {
      throw new ForbiddenException('Vous n\'êtes pas le destinataire');
    }
    if (friendship.status !== 'PENDING') {
      throw new BadRequestException('Cette invitation a déjà été traitée');
    }

    const updated = await this.prisma.friendship.update({
      where: { id: friendshipId },
      data: {
        status: accept ? 'ACCEPTED' : 'REJECTED',
        respondedAt: new Date(),
      },
    });

    if (accept) {
      await this.prisma.user.update({
        where: { id: friendship.requesterId },
        data: { friendCount: { increment: 1 } },
      });
      await this.prisma.user.update({
        where: { id: userId },
        data: { friendCount: { increment: 1 } },
      });
    }

    return updated;
  }

  async cancelRequest(userId: string, friendshipId: string) {
    const friendship = await this.prisma.friendship.findUnique({
      where: { id: friendshipId },
    });
    if (!friendship) {
      throw new NotFoundException('Invitation introuvable');
    }
    if (friendship.requesterId !== userId) {
      throw new ForbiddenException('Vous n\'êtes pas l\'émetteur');
    }
    if (friendship.status !== 'PENDING') {
      throw new BadRequestException('Impossible d\'annuler');
    }

    return this.prisma.friendship.delete({ where: { id: friendshipId } });
  }

  async removeFriend(userId: string, friendId: string) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        status: 'ACCEPTED',
        OR: [
          { requesterId: userId, addresseeId: friendId },
          { requesterId: friendId, addresseeId: userId },
        ],
      },
    });
    if (!friendship) {
      throw new NotFoundException('Ami introuvable');
    }

    await this.prisma.friendship.delete({ where: { id: friendship.id } });

    await this.prisma.user.update({
      where: { id: userId },
      data: { friendCount: { decrement: 1 } },
    });
    await this.prisma.user.update({
      where: { id: friendId },
      data: { friendCount: { decrement: 1 } },
    });

    return { message: 'Ami supprimé' };
  }

  async blockUser(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) {
      throw new BadRequestException('Impossible de se bloquer soi-même');
    }

    const blockedUser = await this.prisma.user.findUnique({
      where: { id: blockedId },
    });
    if (!blockedUser) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    await this.prisma.block.create({
      data: { blockerId, blockedId },
    });

    await this.prisma.friendship.deleteMany({
      where: {
        status: 'ACCEPTED',
        OR: [
          { requesterId: blockerId, addresseeId: blockedId },
          { requesterId: blockedId, addresseeId: blockerId },
        ],
      },
    });

    return { message: 'Utilisateur bloqué' };
  }

  async unblockUser(blockerId: string, blockedId: string) {
    return this.prisma.block.delete({
      where: {
        blockerId_blockedId: { blockerId, blockedId },
      },
    });
  }

  async getPendingRequests(userId: string) {
    return this.prisma.friendship.findMany({
      where: { addresseeId: userId, status: 'PENDING' },
      include: {
        requester: {
          select: { id: true, pseudo: true, avatar: true, bio: true },
        },
      },
    });
  }

  async getSentRequests(userId: string) {
    return this.prisma.friendship.findMany({
      where: { requesterId: userId, status: 'PENDING' },
      include: {
        addressee: {
          select: { id: true, pseudo: true, avatar: true, bio: true },
        },
      },
    });
  }

  async isBlocked(userId: string, targetId: string): Promise<boolean> {
    const block = await this.prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: targetId },
          { blockerId: targetId, blockedId: userId },
        ],
      },
    });
    return !!block;
  }

  async areFriends(userId: string, targetId: string): Promise<boolean> {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        status: 'ACCEPTED',
        OR: [
          { requesterId: userId, addresseeId: targetId },
          { requesterId: targetId, addresseeId: userId },
        ],
      },
    });
    return !!friendship;
  }
}
