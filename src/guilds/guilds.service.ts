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
export class GuildsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly friendshipsService: FriendshipsService,
  ) {}

  async create(
    ownerId: string,
    data: {
      name: string;
      slug: string;
      description?: string;
      category?: string;
      emblem?: string;
      banner?: string;
      isPublic?: boolean;
    },
  ) {
    const existing = await this.prisma.guild.findUnique({
      where: { slug: data.slug },
    });
    if (existing) {
      throw new BadRequestException('Ce slug est déjà utilisé');
    }

    const guild = await this.prisma.guild.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        category: data.category,
        emblem: data.emblem,
        banner: data.banner,
        isPublic: data.isPublic ?? true,
        ownerId,
        members: {
          create: { userId: ownerId, role: 'OWNER' },
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, pseudo: true, avatar: true } } },
        },
      },
    });

    await this.prisma.user.update({
      where: { id: ownerId },
      data: { otakuLevel: { increment: 1 } },
    });

    return guild;
  }

  async getGuilds(userId?: string, isPublic?: boolean) {
    return this.prisma.guild.findMany({
      where: {
        ...(isPublic !== undefined ? { isPublic } : {}),
      },
      include: {
        owner: { select: { id: true, pseudo: true } },
        members: {
          include: { user: { select: { id: true, pseudo: true, avatar: true } } },
        },
        _count: { select: { members: true } },
      },
      orderBy: { memberCount: 'desc' },
    });
  }

  async getById(id: string, userId?: string) {
    const guild = await this.prisma.guild.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, pseudo: true } },
        members: {
          include: { user: { select: { id: true, pseudo: true, avatar: true } } },
        },
        channels: true,
      },
    });
    if (!guild) {
      throw new NotFoundException('Guilde introuvable');
    }
    if (!guild.isPublic && userId) {
      const member = await this.prisma.guildMember.findFirst({
        where: { guildId: id, userId },
      });
      if (!member && guild.ownerId !== userId) {
        throw new ForbiddenException('Accès à cette guilde interdit');
      }
    }
    return guild;
  }

  async updateGuild(
    guildId: string,
    userId: string,
    data: {
      name?: string;
      description?: string;
      category?: string;
      emblem?: string;
      banner?: string;
      isPublic?: boolean;
    },
  ) {
    const member = await this.prisma.guildMember.findFirst({
      where: { guildId, userId },
    });
    if (!member) {
      throw new ForbiddenException('Vous n\'êtes pas membre de cette guilde');
    }
    if (!['OWNER', 'ADMIN'].includes(member.role)) {
      throw new ForbiddenException('Permissions insuffisantes');
    }

    return this.prisma.guild.update({
      where: { id: guildId },
      data,
    });
  }

  async inviteMember(
    guildId: string,
    inviterId: string,
    inviteeId: string,
  ) {
    const guild = await this.prisma.guild.findUnique({
      where: { id: guildId },
    });
    if (!guild) {
      throw new NotFoundException('Guilde introuvable');
    }

    const inviterMember = await this.prisma.guildMember.findFirst({
      where: { guildId, userId: inviterId },
    });
    if (!inviterMember || !['OWNER', 'ADMIN', 'MODERATOR'].includes(inviterMember.role)) {
      throw new ForbiddenException('Permissions insuffisantes pour inviter');
    }

    const existingMember = await this.prisma.guildMember.findFirst({
      where: { guildId, userId: inviteeId },
    });
    if (existingMember) {
      throw new BadRequestException('Cet utilisateur est déjà membre');
    }

    const existingInvite = await this.prisma.guildInvite.findFirst({
      where: { guildId, inviteeId, status: 'PENDING' },
    });
    if (existingInvite) {
      throw new BadRequestException('Une invitation est déjà en attente');
    }

    const code = Math.random().toString(36).substring(2, 15);

    const guildInvite = await this.prisma.guildInvite.create({
      data: {
        code,
        guildId,
        inviterId,
        inviteeId,
      },
    });

    return guildInvite;
  }

  async respondToInvite(
    userId: string,
    inviteId: string,
    accept: boolean,
  ) {
    const invite = await this.prisma.guildInvite.findUnique({
      where: { id: inviteId },
    });
    if (!invite) {
      throw new NotFoundException('Invitation introuvable');
    }
    if (invite.inviteeId !== userId) {
      throw new ForbiddenException('Vous n\'êtes pas le destinataire');
    }
    if (invite.status !== 'PENDING') {
      throw new BadRequestException('Invitation déjà traitée');
    }

    const updated = await this.prisma.guildInvite.update({
      where: { id: inviteId },
      data: {
        status: accept ? 'ACCEPTED' : 'REJECTED',
        respondedAt: new Date(),
      },
    });

    if (accept) {
      await this.prisma.guildMember.create({
        data: {
          guildId: invite.guildId,
          userId,
          role: 'MEMBER',
          invitedBy: invite.inviterId,
        },
      });
      await this.prisma.guild.update({
        where: { id: invite.guildId },
        data: { memberCount: { increment: 1 } },
      });
    }

    return updated;
  }

  async joinPublicGuild(guildId: string, userId: string) {
    const guild = await this.prisma.guild.findUnique({
      where: { id: guildId },
    });
    if (!guild) {
      throw new NotFoundException('Guilde introuvable');
    }
    if (!guild.isPublic) {
      throw new ForbiddenException('Cette guilde est privée');
    }

    const existing = await this.prisma.guildMember.findFirst({
      where: { guildId, userId },
    });
    if (existing) {
      throw new BadRequestException('Vous êtes déjà membre');
    }

    return this.prisma.guildMember.create({
      data: { guildId, userId, role: 'MEMBER' },
    });
  }

  async leaveGuild(guildId: string, userId: string) {
    const guild = await this.prisma.guild.findUnique({ where: { id: guildId } });
    if (!guild) {
      throw new NotFoundException('Guilde introuvable');
    }
    if (guild.ownerId === userId) {
      throw new BadRequestException('Le propriétaire ne peut pas quitter sa guilde');
    }

    const member = await this.prisma.guildMember.findFirst({
      where: { guildId, userId },
    });
    if (!member) {
      throw new NotFoundException('Vous n\'êtes pas membre de cette guilde');
    }

    await this.prisma.guildMember.delete({ where: { id: member.id } });
    await this.prisma.guild.update({
      where: { id: guildId },
      data: { memberCount: { decrement: 1 } },
    });

    return { message: 'Vous avez quitté la guilde' };
  }

  async kickMember(guildId: string, userId: string, targetId: string) {
    const member = await this.prisma.guildMember.findFirst({
      where: { guildId, userId },
    });
    if (!member || !['OWNER', 'ADMIN'].includes(member.role)) {
      throw new ForbiddenException('Permissions insuffisantes');
    }

    const target = await this.prisma.guildMember.findFirst({
      where: { guildId, userId: targetId },
    });
    if (!target) {
      throw new NotFoundException('Membre introuvable');
    }
    if (target.role === 'OWNER') {
      throw new ForbiddenException('Impossible d\'exclure le propriétaire');
    }

    await this.prisma.guildMember.delete({ where: { id: target.id } });
    await this.prisma.guild.update({
      where: { id: guildId },
      data: { memberCount: { decrement: 1 } },
    });

    return { message: 'Membre exclu' };
  }

  async changeRole(guildId: string, userId: string, targetId: string, role: 'OWNER' | 'ADMIN' | 'MODERATOR' | 'MEMBER') {
    const member = await this.prisma.guildMember.findFirst({
      where: { guildId, userId },
    });
    if (!member || member.role !== 'OWNER') {
      throw new ForbiddenException('Seul le propriétaire peut modifier les rôles');
    }

    return this.prisma.guildMember.update({
      where: { id: targetId, guildId },
      data: { role },
    });
  }

  async getMyGuilds(userId: string) {
    return this.prisma.guildMember.findMany({
      where: { userId },
      include: {
        guild: {
          include: {
            _count: { select: { members: true } },
          },
        },
      },
    });
  }

  async createChannel(
    guildId: string,
    userId: string,
    data: { name: string; type?: string },
  ) {
    const member = await this.prisma.guildMember.findFirst({
      where: { guildId, userId },
    });
    if (!member || !['OWNER', 'ADMIN'].includes(member.role)) {
      throw new ForbiddenException('Permissions insuffisantes');
    }

    return this.prisma.guildChannel.create({
      data: {
        guildId,
        name: data.name,
        type: data.type ?? 'text',
      },
    });
  }

  async sendGuildMessage(
    channelId: string,
    senderId: string,
    data: {
      type: 'TEXT' | 'PHOTO' | 'VOICE';
      content?: string;
      mediaUrl?: string;
      mediaType?: string;
    },
  ) {
    const channel = await this.prisma.guildChannel.findUnique({
      where: { id: channelId },
    });
    if (!channel) {
      throw new NotFoundException('Salon introuvable');
    }

    const member = await this.prisma.guildMember.findFirst({
      where: { guildId: channel.guildId, userId: senderId },
    });
    if (!member) {
      throw new ForbiddenException('Accès à ce salon interdit');
    }

    return this.prisma.guildMessage.create({
      data: {
        channelId,
        senderId,
        type: data.type,
        content: data.content,
        mediaUrl: data.mediaUrl,
        mediaType: data.mediaType,
      },
      include: {
        sender: { select: { id: true, pseudo: true, avatar: true } },
      },
    });
  }

  async getGuildMessages(channelId: string, userId: string, take = 50) {
    const channel = await this.prisma.guildChannel.findUnique({
      where: { id: channelId },
    });
    if (!channel) {
      throw new NotFoundException('Salon introuvable');
    }

    const member = await this.prisma.guildMember.findFirst({
      where: { guildId: channel.guildId, userId },
    });
    if (!member) {
      throw new ForbiddenException('Accès interdit');
    }

    return this.prisma.guildMessage.findMany({
      where: { channelId, deletedAt: null },
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        sender: { select: { id: true, pseudo: true, avatar: true } },
      },
    });
  }
}
