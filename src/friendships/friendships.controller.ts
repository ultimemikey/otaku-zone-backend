import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { FriendshipsService } from './friendships.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/user.decorator';

@Controller('friendships')
@UseGuards(JwtAuthGuard)
export class FriendshipsController {
  constructor(private readonly friendshipsService: FriendshipsService) {}

  @Post('request/:pseudo')
  async sendRequest(
    @CurrentUser() user: any,
    @Param('pseudo') pseudo: string,
  ) {
    return this.friendshipsService.sendRequest(user.id, pseudo);
  }

  @Patch('respond/:friendshipId')
  async respond(
    @CurrentUser() user: any,
    @Param('friendshipId') friendshipId: string,
    @Body() body: { accept: boolean },
  ) {
    return this.friendshipsService.respondToRequest(user.id, friendshipId, body.accept);
  }

  @Delete('cancel/:friendshipId')
  async cancel(
    @CurrentUser() user: any,
    @Param('friendshipId') friendshipId: string,
  ) {
    return this.friendshipsService.cancelRequest(user.id, friendshipId);
  }

  @Delete('remove/:friendId')
  async removeFriend(
    @CurrentUser() user: any,
    @Param('friendId') friendId: string,
  ) {
    return this.friendshipsService.removeFriend(user.id, friendId);
  }

  @Post('block/:blockedId')
  async blockUser(
    @CurrentUser() user: any,
    @Param('blockedId') blockedId: string,
  ) {
    return this.friendshipsService.blockUser(user.id, blockedId);
  }

  @Delete('unblock/:blockedId')
  async unblockUser(
    @CurrentUser() user: any,
    @Param('blockedId') blockedId: string,
  ) {
    return this.friendshipsService.unblockUser(user.id, blockedId);
  }

  @Get('pending')
  async getPending(@CurrentUser() user: any) {
    return this.friendshipsService.getPendingRequests(user.id);
  }

  @Get('sent')
  async getSent(@CurrentUser() user: any) {
    return this.friendshipsService.getSentRequests(user.id);
  }

  @Get('friends')
  async getFriends(@CurrentUser() user: any) {
    return this.friendshipsService.getPendingRequests(user.id);
  }

  @Get('status/:targetId')
  async getRelationshipStatus(
    @CurrentUser() user: any,
    @Param('targetId') targetId: string,
  ) {
    const [isBlocked, areFriends] = await Promise.all([
      this.friendshipsService.isBlocked(user.id, targetId),
      this.friendshipsService.areFriends(user.id, targetId),
    ]);
    return { isBlocked, areFriends };
  }
}
