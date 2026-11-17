import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { MedicinesService } from './medicines.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateMedicineDto } from './dto/create-medicine.dto.js';
import { UpdateMedicineDto } from './dto/update-medicine.dto.js';
import { QueryMedicineDto } from './dto/query-medicine.dto.js';
import { VerifyMedicineDto } from './dto/verify-medicine.dto.js';

@Controller('medicines')
@UseGuards(JwtAuthGuard)
export class MedicinesController {
  constructor(private readonly medicinesService: MedicinesService) {}

  @Post()
  async create(@Request() req: any, @Body() dto: CreateMedicineDto) {
    const clinicId = req.user.clinicId;
    const doctorId = req.user.doctor?.id;
    const userId = req.user.userId;
    return this.medicinesService.create(clinicId, doctorId, userId, dto);
  }

  @Get('stats')
  async getStats() {
    return this.medicinesService.getStats();
  }

  @Get()
  async findAll(@Query() query: QueryMedicineDto) {
    return this.medicinesService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.medicinesService.findOne(id);
  }

  @Put(':id')
  async update(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateMedicineDto,
  ) {
    const clinicId = req.user.clinicId;
    const doctorId = req.user.doctor?.id;
    const userId = req.user.userId;
    return this.medicinesService.update(id, clinicId, doctorId, userId, dto);
  }

  @Patch(':id/verify')
  async verify(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: VerifyMedicineDto,
  ) {
    const clinicId = req.user.clinicId;
    const doctorId = req.user.doctor?.id;
    const userId = req.user.userId;
    const approverName = req.user.doctor?.fullName || req.user.email;
    return this.medicinesService.verify(id, clinicId, doctorId, userId, approverName, dto);
  }

  @Patch(':id/archive')
  async archive(@Request() req: any, @Param('id') id: string) {
    const clinicId = req.user.clinicId;
    const doctorId = req.user.doctor?.id;
    const userId = req.user.userId;
    const approverName = req.user.doctor?.fullName || req.user.email;
    return this.medicinesService.archive(id, clinicId, doctorId, userId, approverName);
  }

  @Get(':id/history')
  async getHistory(@Param('id') id: string) {
    return this.medicinesService.getHistory(id);
  }

  @Get(':id/prescribed-patients')
  async getPrescribedPatients(
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = parseInt(page || '1', 10);
    const limitNum = parseInt(limit || '10', 10);
    return this.medicinesService.getPrescribedPatients(id, pageNum, limitNum);
  }
}

