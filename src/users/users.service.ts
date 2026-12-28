import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        pseudo: true,
        avatar: true,
        banner: true,
        bio: true,
        favoriteAnime: true,
        favoriteManga: true,
        favoriteCharacter: true,
        otakuLevel: true,
        friendCount: true,
        privacyLevel: true,
        isActive: true,
        emailVerified: true,
        lastSeenAt: true,
        createdAt: true,
        updatedAt: true,
        settings: true,
      },
    });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }
    return user;
  }

  async findByPseudo(pseudo: string) {
    return this.prisma.user.findUnique({
      where: { pseudo },
      select: {
        id: true,
        pseudo: true,
        avatar: true,
        banner: true,
        bio: true,
        favoriteAnime: true,
        favoriteManga: true,
        favoriteCharacter: true,
        otakuLevel: true,
        privacyLevel: true,
        createdAt: true,
      },
    });
  }

  async search(query: string, currentUserId: string) {
    return this.prisma.user.findMany({
      where: {
        pseudo: {
          contains: query,
          mode: 'insensitive',
        },
        isActive: true,
        NOT: { id: currentUserId },
      },
      select: {
        id: true,
        pseudo: true,
        avatar: true,
        banner: true,
        bio: true,
        favoriteAnime: true,
        otakuLevel: true,
        privacyLevel: true,
      },
      take: 20,
    });
  }

  async updateProfile(
    userId: string,
    data: {
      pseudo?: string;
      bio?: string;
      favoriteAnime?: string;
      favoriteManga?: string;
      favoriteCharacter?: string;
      privacyLevel?: 'PUBLIC' | 'FRIENDS' | 'PRIVATE';
    },
  ) {
    if (data.pseudo) {
      const existing = await this.prisma.user.findUnique({
        where: { pseudo: data.pseudo },
      });
      if (existing && existing.id !== userId) {
        throw new BadRequestException('Ce pseudo est déjà utilisé');
      }
    }

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        pseudo: true,
        bio: true,
        favoriteAnime: true,
        favoriteManga: true,
        favoriteCharacter: true,
        privacyLevel: true,
        updatedAt: true,
      },
    });
  }

  async updateAvatar(userId: string, avatarUrl: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { avatar: avatarUrl },
      select: { id: true, avatar: true },
    });
  }

  async updateBanner(userId: string, bannerUrl: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { banner: bannerUrl },
      select: { id: true, banner: true },
    });
  }

  async updateLastSeen(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { lastSeenAt: new Date() },
    });
  }

  async deactivateAccount(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { isActive: false, deletedAt: new Date() },
    });
  }

  async getFriends(userId: string) {
    return this.prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
      include: {
        requester: {
          select: {
            id: true,
            pseudo: true,
            avatar: true,
            bio: true,
            otakuLevel: true,
            lastSeenAt: true,
            isActive: true,
          },
        },
        addressee: {
          select: {
            id: true,
            pseudo: true,
            avatar: true,
            bio: true,
            otakuLevel: true,
            lastSeenAt: true,
            isActive: true,
          },
        },
      },
    });
  }
}
