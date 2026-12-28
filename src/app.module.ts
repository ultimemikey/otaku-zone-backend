import { Module } from '@nestjs/common';
import { AppConfigModule as NestConfigModule } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { SecurityModule } from './security/security.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { FriendshipsModule } from './friendships/friendships.module';
import { StatusesModule } from './statuses/statuses.module';
import { MessagesModule } from './messages/messages.module';
import { GuildsModule } from './guilds/guilds.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ReportsModule } from './reports/reports.module';
import { UploadModule } from './upload/upload.module';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    NestConfigModule,
    PrismaModule,
    SecurityModule,
    ScheduleModule.forRoot(),
    CacheModule.register({
      isGlobal: true,
      ttl: 300,
      max: 100,
    }),
    AuthModule,
    UsersModule,
    FriendshipsModule,
    StatusesModule,
    MessagesModule,
    GuildsModule,
    NotificationsModule,
    ReportsModule,
    UploadModule,
  ],
})
export class AppModule {}
