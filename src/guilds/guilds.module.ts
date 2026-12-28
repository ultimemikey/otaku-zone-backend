import { Module } from '@nestjs/common';
import { GuildsService } from './guilds.service';
import { GuildsController } from './guilds.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { FriendshipsModule } from '../friendships/friendships.module';

@Module({
  imports: [PrismaModule, FriendshipsModule],
  controllers: [GuildsController],
  providers: [GuildsService],
  exports: [GuildsService],
})
export class GuildsModule {}
