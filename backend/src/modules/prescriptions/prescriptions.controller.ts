import { Controller, Get, Patch, Param, Query, UseGuards, Request } from '@nestjs/common';
import { PrescriptionsService } from './prescriptions.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('prescriptions')
@UseGuards(JwtAuthGuard)
export class PrescriptionsController {
  constructor(private readonly prescriptionsService: PrescriptionsService) {}

  @Get()
  async findAll(
    @Request() req: any,
    @Query('patientId') patientId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.prescriptionsService.findAll(req.user.clinicId, {
      patientId,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.prescriptionsService.findOne(id);
  }

  @Patch(':id/approve')
  async approve(@Request() req: any, @Param('id') id: string) {
    return this.prescriptionsService.approve(id, req.user.doctor.id, req.user.userId);
  }
}
