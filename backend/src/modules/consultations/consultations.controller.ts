import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ConsultationsService } from './consultations.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('consultations')
@UseGuards(JwtAuthGuard)
export class ConsultationsController {
  constructor(private readonly consultationsService: ConsultationsService) {}

  @Post()
  async create(@Request() req: any, @Body() body: any) {
    const doctorId = req.user.doctor?.id;
    return this.consultationsService.create(req.user.clinicId, doctorId, body, req.user.userId);
  }

  @Get()
  async findAll(
    @Request() req: any,
    @Query('patientId') patientId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.consultationsService.findAll(req.user.clinicId, {
      patientId,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.consultationsService.findOne(id);
  }

  @Get(':id/intelligence')
  async getClinicalIntelligence(@Param('id') id: string) {
    return this.consultationsService.getClinicalIntelligence(id);
  }
}
