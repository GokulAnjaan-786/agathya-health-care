import { Module } from '@nestjs/common';
import { MedicalKnowledgeController } from './medical-knowledge.controller.js';
import { MedicalKnowledgeService } from './medical-knowledge.service.js';

@Module({
  controllers: [MedicalKnowledgeController],
  providers: [MedicalKnowledgeService],
  exports: [MedicalKnowledgeService],
})
export class MedicalKnowledgeModule {}

