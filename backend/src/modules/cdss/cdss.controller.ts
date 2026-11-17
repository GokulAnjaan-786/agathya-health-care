import { Controller, Post, Get, Body, Param, UseGuards, Request } from '@nestjs/common';
import { CdssService } from './cdss.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { MatchSymptomsDto } from './dto/match-symptoms.dto.js';

@Controller('cdss')
@UseGuards(JwtAuthGuard)
export class CdssController {
  constructor(private readonly cdssService: CdssService) {}

  @Post('match')
  async matchSymptoms(@Request() req: any, @Body() dto: MatchSymptomsDto) {
    const clinicId = req.user.clinicId;
    const userId = req.user.userId;
    return this.cdssService.matchSymptoms(clinicId, userId, dto);
  }

  @Get('diseases/:id/medicines')
  async getDiseaseMedicines(@Param('id') diseaseId: string) {
    return this.cdssService.getDiseaseMedicines(diseaseId);
  }
}

