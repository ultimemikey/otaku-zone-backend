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
import { StatusesService } from './statuses.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/user.decorator';

@Controller('statuses')
@UseGuards(JwtAuthGuard)
export class StatusesController {
  constructor(private readonly statusesService: StatusesService) {}

  @Post()
  async createStatus(
    @CurrentUser() user: any,
    @Body()
    body: {
      type: 'PHOTO' | 'TEXT' | 'MOOD' | 'QUOTE';
      content?: string;
      mediaUrl?: string;
      mediaType?: string;
      privacyLevel?: 'PUBLIC' | 'FRIENDS' | 'PRIVATE';
    },
  ) {
    return this.statusesService.create(user.id, body);
  }

  @Get('feed')
  async getFeed(@CurrentUser() user: any) {
    return this.statusesService.getForUser(user.id);
  }

  @Post(':statusId/view')
  async viewStatus(
    @CurrentUser() user: any,
    @Param('statusId') statusId: string,
  ) {
    return this.statusesService.viewStatus(user.id, statusId);
  }

  @Delete(':statusId')
  async deleteStatus(
    @CurrentUser() user: any,
    @Param('statusId') statusId: string,
  ) {
    return this.statusesService.deleteStatus(user.id, statusId);
  }

  @Post(':statusId/react')
  async reactToStatus(
    @CurrentUser() user: any,
    @Param('statusId') statusId: string,
    @Body() body: { emoji: string },
  ) {
    return this.statusesService.reactToStatus(user.id, statusId, body.emoji);
  }

  @Get(':statusId/viewers')
  async getViewers(
    @CurrentUser() user: any,
    @Param('statusId') statusId: string,
  ) {
    return this.statusesService.getViewers(statusId, user.id);
  }
}
