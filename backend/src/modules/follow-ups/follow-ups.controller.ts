import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { FollowUpsService } from './follow-ups.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { FollowUpStatus } from '@prisma/client';

@Controller('follow-ups')
@UseGuards(JwtAuthGuard)
export class FollowUpsController {
  constructor(private readonly followUpsService: FollowUpsService) {}

  @Get()
  async findAll(
    @Request() req: any,
    @Query('status') status?: FollowUpStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.followUpsService.findAll(req.user.clinicId, {
      status,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
    });
  }

  @Post()
  async create(@Request() req: any, @Body() body: any) {
    return this.followUpsService.create(req.user.clinicId, req.user.doctor.id, body);
  }

  @Patch(':id/status')
  async updateStatus(@Param('id') id: string, @Body() body: any) {
    return this.followUpsService.updateStatus(id, body);
  }
}

