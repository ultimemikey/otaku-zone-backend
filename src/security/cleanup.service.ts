import {
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CleanupService implements OnModuleInit {
  private readonly logger = new Logger(CleanupService.name);

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    this.logger.log('Cleanup service initialized');
  }

  @Cron('0 * * * *')
  async cleanupExpiredStatuses() {
    const result = await this.prisma.status.updateMany({
      where: {
        expiresAt: { lt: new Date() },
        deletedAt: null,
      },
      data: { deletedAt: new Date() },
    });
    this.logger.log(`Cleaned up ${result.count} expired statuses`);
  }

  @Cron('0 * * * *')
  async cleanupExpiredMessages() {
    const result = await this.prisma.message.updateMany({
      where: {
        expiresAt: { lt: new Date() },
        deletedAt: null,
      },
      data: { deletedAt: new Date() },
    });
    this.logger.log(`Cleaned up ${result.count} expired messages`);
  }

  @Cron('0 3 * * *')
  async cleanupExpiredSessions() {
    const result = await this.prisma.session.deleteMany({
      where: {
        OR: [
          { status: 'REVOKED' },
          { expiresAt: { lt: new Date() } },
        ],
      },
    });
    this.logger.log(`Cleaned up ${result.count} expired sessions`);
  }

  @Cron('0 4 * * 0')
  async cleanupOldReports() {
    const result = await this.prisma.report.deleteMany({
      where: {
        status: 'DISMISSED',
        updatedAt: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    });
    this.logger.log(`Cleaned up ${result.count} old dismissed reports`);
  }
}
