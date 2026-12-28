import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/user.decorator';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversations')
  async getConversations(@CurrentUser() user: any) {
    return this.messagesService.getConversations(user.id);
  }

  @Get('conversations/:conversationId/messages')
  async getMessages(
    @CurrentUser() user: any,
    @Param('conversationId') conversationId: string,
    @Query('cursor') cursor?: string,
    @Query('take') take?: string,
  ) {
    return this.messagesService.getConversationMessages(
      user.id,
      conversationId,
      cursor,
      take ? parseInt(take, 10) : 50,
    );
  }

  @Post('conversations/:conversationId/send')
  async sendMessage(
    @CurrentUser() user: any,
    @Param('conversationId') conversationId: string,
    @Body()
    body: {
      type: 'TEXT' | 'PHOTO' | 'VOICE';
      content?: string;
      mediaUrl?: string;
      mediaType?: string;
      mediaDuration?: number;
    },
  ) {
    return this.messagesService.sendMessage(conversationId, user.id, body);
  }

  @Patch('conversations/:conversationId/read')
  async markAsRead(
    @CurrentUser() user: any,
    @Param('conversationId') conversationId: string,
    @Body() body: { messageId?: string },
  ) {
    return this.messagesService.markAsRead(
      conversationId,
      user.id,
      body.messageId,
    );
  }

  @Delete('messages/:messageId')
  async deleteMessage(
    @CurrentUser() user: any,
    @Param('messageId') messageId: string,
  ) {
    return this.messagesService.deleteMessage(user.id, messageId);
  }

  @Get('unread-count')
  async getUnreadCount(@CurrentUser() user: any) {
    return this.messagesService.getUnreadCount(user.id);
  }

  @Post('conversation/:userId')
  async createPrivateConversation(
    @CurrentUser() user: any,
    @Param('userId') userId: string,
  ) {
    return this.messagesService.createPrivateConversation(user.id, userId);
  }
}
