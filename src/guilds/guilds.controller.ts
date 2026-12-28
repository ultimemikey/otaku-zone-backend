import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { GuildsService } from './guilds.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/user.decorator';

@Controller('guilds')
@UseGuards(JwtAuthGuard)
export class GuildsController {
  constructor(private readonly guildsService: GuildsService) {}

  @Post()
  async createGuild(
    @CurrentUser() user: any,
    @Body()
    body: {
      name: string;
      slug: string;
      description?: string;
      category?: string;
      emblem?: string;
      banner?: string;
      isPublic?: boolean;
    },
  ) {
    return this.guildsService.create(user.id, body);
  }

  @Get()
  async getGuilds(
    @CurrentUser() user: any,
    @Query('isPublic') isPublic?: string,
  ) {
    return this.guildsService.getGuilds(
      user.id,
      isPublic === 'true' ? true : isPublic === 'false' ? false : undefined,
    );
  }

  @Get('my')
  async getMyGuilds(@CurrentUser() user: any) {
    return this.guildsService.getMyGuilds(user.id);
  }

  @Get(':id')
  async getGuild(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.guildsService.getById(id, user.id);
  }

  @Patch(':id')
  async updateGuild(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.guildsService.updateGuild(id, user.id, body);
  }

  @Post(':guildId/invite/:inviteeId')
  async inviteMember(
    @CurrentUser() user: any,
    @Param('guildId') guildId: string,
    @Param('inviteeId') inviteeId: string,
  ) {
    return this.guildsService.inviteMember(guildId, user.id, inviteeId);
  }

  @Post('invites/:inviteId/respond')
  async respondToInvite(
    @CurrentUser() user: any,
    @Param('inviteId') inviteId: string,
    @Body() body: { accept: boolean },
  ) {
    return this.guildsService.respondToInvite(user.id, inviteId, body.accept);
  }

  @Post(':guildId/join')
  async joinPublicGuild(
    @CurrentUser() user: any,
    @Param('guildId') guildId: string,
  ) {
    return this.guildsService.joinPublicGuild(guildId, user.id);
  }

  @Delete(':guildId/leave')
  async leaveGuild(
    @CurrentUser() user: any,
    @Param('guildId') guildId: string,
  ) {
    return this.guildsService.leaveGuild(guildId, user.id);
  }

  @Delete(':guildId/members/:targetId')
  async kickMember(
    @CurrentUser() user: any,
    @Param('guildId') guildId: string,
    @Param('targetId') targetId: string,
  ) {
    return this.guildsService.kickMember(guildId, user.id, targetId);
  }

  @Patch(':guildId/members/:targetId/role')
  async changeRole(
    @CurrentUser() user: any,
    @Param('guildId') guildId: string,
    @Param('targetId') targetId: string,
    @Body() body: { role: 'OWNER' | 'ADMIN' | 'MODERATOR' | 'MEMBER' },
  ) {
    return this.guildsService.changeRole(guildId, user.id, targetId, body.role);
  }

  @Post(':guildId/channels')
  async createChannel(
    @CurrentUser() user: any,
    @Param('guildId') guildId: string,
    @Body() body: { name: string; type?: string },
  ) {
    return this.guildsService.createChannel(guildId, user.id, body);
  }

  @Post('channels/:channelId/messages')
  async sendGuildMessage(
    @CurrentUser() user: any,
    @Param('channelId') channelId: string,
    @Body()
    body: {
      type: 'TEXT' | 'PHOTO' | 'VOICE';
      content?: string;
      mediaUrl?: string;
      mediaType?: string;
    },
  ) {
    return this.guildsService.sendGuildMessage(channelId, user.id, body);
  }

  @Get('channels/:channelId/messages')
  async getGuildMessages(
    @Param('channelId') channelId: string,
    @CurrentUser() user: any,
    @Query('take') take?: string,
  ) {
    return this.guildsService.getGuildMessages(
      channelId,
      user.id,
      take ? parseInt(take, 10) : 50,
    );
  }
}
