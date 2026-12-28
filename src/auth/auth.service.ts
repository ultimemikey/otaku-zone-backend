import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { SecurityConfigService } from '../config/config.service';
import { Prisma } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  pseudo: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly securityConfig: SecurityConfigService,
  ) {}

  async register(data: {
    email: string;
    pseudo: string;
    password: string;
  }) {
    const existingEmail = await this.prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existingEmail) {
      throw new ConflictException('Cet email est déjà utilisé');
    }

    const existingPseudo = await this.prisma.user.findUnique({
      where: { pseudo: data.pseudo },
    });
    if (existingPseudo) {
      throw new ConflictException('Ce pseudo est déjà utilisé');
    }

    if (data.password.length < 8) {
      throw new BadRequestException(
        'Le mot de passe doit contenir au moins 8 caractères',
      );
    }

    const passwordHash = await bcrypt.hash(
      data.password,
      this.securityConfig.bcryptSaltRounds,
    );

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        pseudo: data.pseudo,
        password: passwordHash,
      },
      select: {
        id: true,
        email: true,
        pseudo: true,
        createdAt: true,
      },
    });

    await this.prisma.userSetting.create({
      data: { userId: user.id },
    });

    return user;
  }

  async login(data: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: data.email },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Identifiants invalides');
    }

    const isPasswordValid = await bcrypt.compare(
      data.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Identifiants invalides');
    }

    return this.generateTokens(user);
  }

  async refreshToken(refreshToken: string) {
    const session = await this.prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });

    if (
      !session ||
      session.status !== 'ACTIVE' ||
      session.expiresAt < new Date()
    ) {
      throw new UnauthorizedException('Session invalide ou expirée');
    }

    await this.prisma.session.update({
      where: { id: session.id },
      data: { status: 'REVOKED' },
    });

    return this.generateTokens(session.user);
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      await this.prisma.session.updateMany({
        where: { userId, refreshToken },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
    } else {
      await this.prisma.session.updateMany({
        where: { userId },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
    }
  }

  async revokeAllSessions(userId: string) {
    await this.prisma.session.updateMany({
      where: { userId },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });
  }

  async getSession(userId: string, token: string) {
    return this.prisma.session.findFirst({
      where: { userId, token, status: 'ACTIVE' },
    });
  }

  private async generateTokens(user: {
    id: string;
    email: string;
    pseudo: string;
  }) {
    const payload = {
      sub: user.id,
      email: user.email,
      pseudo: user.pseudo,
    } as Record<string, any>;

    const accessToken = this.jwtService.sign(payload, {
      secret: this.securityConfig.jwtAccessSecret,
      expiresIn: this.securityConfig.jwtAccessExpiresIn as any,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.securityConfig.jwtRefreshSecret,
      expiresIn: this.securityConfig.jwtRefreshExpiresIn as any,
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        token: accessToken,
        refreshToken,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        pseudo: user.pseudo,
      },
    };
  }
}
