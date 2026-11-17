import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { MedicalKnowledgeService } from './medical-knowledge.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { VerificationStatus } from '@prisma/client';

@Controller('medical-knowledge')
@UseGuards(JwtAuthGuard)
export class MedicalKnowledgeController {
  constructor(private readonly medicalKnowledgeService: MedicalKnowledgeService) {}

  @Get('diseases')
  async getDiseases(
    @Query('query') query?: string,
    @Query('status') status?: VerificationStatus,
    @Query('verifiedOnly') verifiedOnly?: string,
  ) {
    return this.medicalKnowledgeService.findAllDiseases({
      query,
      status,
      verifiedOnly: verifiedOnly === 'true',
    });
  }

  @Get('diseases/:id')
  async getDiseaseById(@Param('id') id: string) {
    return this.medicalKnowledgeService.findDiseaseById(id);
  }

  @Post('diseases')
  async createDisease(@Body() body: any) {
    return this.medicalKnowledgeService.createDisease(body);
  }

  @Patch('diseases/:id/verify')
  async verifyDisease(
    @Request() req: any,
    @Param('id') id: string,
    @Body() body: { status: VerificationStatus; reviewNotes?: string },
  ) {
    const approverName = req.user.doctor?.fullName || req.user.email;
    return this.medicalKnowledgeService.verifyDisease(id, approverName, body.status, body.reviewNotes);
  }

  @Get('symptoms')
  async getSymptoms(
    @Query('query') query?: string,
    @Query('status') status?: VerificationStatus,
    @Query('verifiedOnly') verifiedOnly?: string,
  ) {
    return this.medicalKnowledgeService.findAllSymptoms({
      query,
      status,
      verifiedOnly: verifiedOnly === 'true',
    });
  }

  @Post('symptoms')
  async createSymptom(@Body() body: any) {
    return this.medicalKnowledgeService.createSymptom(body);
  }

  @Patch('symptoms/:id/verify')
  async verifySymptom(
    @Request() req: any,
    @Param('id') id: string,
    @Body() body: { status: VerificationStatus },
  ) {
    const approverName = req.user.doctor?.fullName || req.user.email;
    return this.medicalKnowledgeService.verifySymptom(id, approverName, body.status);
  }

  @Get('medicines')
  async getMedicines(
    @Query('query') query?: string,
    @Query('formulationType') formulationType?: string,
    @Query('status') status?: VerificationStatus,
    @Query('verifiedOnly') verifiedOnly?: string,
  ) {
    return this.medicalKnowledgeService.findAllMedicines({
      query,
      formulationType,
      status,
      verifiedOnly: verifiedOnly === 'true',
    });
  }

  @Get('medicines/:id')
  async getMedicineById(@Param('id') id: string) {
    return this.medicalKnowledgeService.findMedicineById(id);
  }

  @Post('medicines')
  async createMedicine(@Body() body: any) {
    return this.medicalKnowledgeService.createMedicine(body);
  }

  @Patch('medicines/:id/verify')
  async verifyMedicine(
    @Request() req: any,
    @Param('id') id: string,
    @Body() body: { status: VerificationStatus; reviewNotes?: string },
  ) {
    const approverName = req.user.doctor?.fullName || req.user.email;
    return this.medicalKnowledgeService.verifyMedicine(id, approverName, body.status, body.reviewNotes);
  }

  @Post('import')
  async importBatch(@Body() body: { type: 'diseases' | 'medicines' | 'symptoms'; items: any[] }) {
    return this.medicalKnowledgeService.importBatch(body.type, body.items);
  }
}
