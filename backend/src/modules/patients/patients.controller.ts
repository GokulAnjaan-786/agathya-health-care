import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { PatientsService } from './patients.service.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { TreatmentConditionStatus } from '@prisma/client';

@Controller('patients')
@UseGuards(JwtAuthGuard)
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  async create(@Request() req: any, @Body() createPatientDto: CreatePatientDto) {
    return this.patientsService.create(req.user.clinicId, createPatientDto, req.user.userId);
  }

  @Get()
  async findAll(
    @Request() req: any,
    @Query('query') query?: string,
    @Query('status') status?: TreatmentConditionStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    return this.patientsService.findAll(req.user.clinicId, {
      query,
      status,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
      sortBy,
      sortOrder,
    });
  }

  @Get(':id')
  async findOne(@Request() req: any, @Param('id') id: string) {
    return this.patientsService.findOne(id, req.user.userId);
  }

  @Put(':id')
  async update(@Request() req: any, @Param('id') id: string, @Body() updateDto: Partial<CreatePatientDto>) {
    return this.patientsService.update(id, updateDto, req.user.userId);
  }
}
