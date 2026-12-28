import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/user.decorator';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  async createReport(
    @CurrentUser() user: any,
    @Body()
    body: {
      targetType: string;
      targetId: string;
      reason: string;
      description?: string;
    },
  ) {
    return this.reportsService.create(user.id, body);
  }

  @Get('pending')
  async getPendingReports() {
    return this.reportsService.getPending();
  }

  @Patch(':reportId/review')
  async reviewReport(
    @Param('reportId') reportId: string,
    @Body() body: { status: string },
  ) {
    return this.reportsService.review(reportId, 'system', body.status as any);
  }
}
