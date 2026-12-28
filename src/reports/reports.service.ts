import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    reporterId: string,
    data: {
      targetType: string;
      targetId: string;
      reason: string;
      description?: string;
    },
  ) {
    const validReasons = [
      'HARASSMENT',
      'SPAM',
      'THREATS',
      'INSULTS',
      'IMPERSONATION',
      'INAPPROPRIATE_CONTENT',
      'SCAM',
      'PRIVACY_VIOLATION',
    ];
    if (!validReasons.includes(data.reason)) {
      throw new BadRequestException('Motif de signalement invalide');
    }

    return this.prisma.report.create({
      data: {
        reporterId,
        targetType: data.targetType,
        targetId: data.targetId,
        reason: data.reason,
        description: data.description,
      },
    });
  }

  async getPending() {
    return this.prisma.report.findMany({
      where: { status: 'PENDING' },
      include: {
        reporter: { select: { id: true, pseudo: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async review(
    reportId: string,
    reviewerId: string,
    status: 'REVIEWED' | 'RESOLVED' | 'DISMISSED',
  ) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
    });
    if (!report) {
      throw new NotFoundException('Signalement introuvable');
    }

    return this.prisma.report.update({
      where: { id: reportId },
      data: { status: status as any, reviewedBy: reviewerId, reviewedAt: new Date() },
    });
  }
}
